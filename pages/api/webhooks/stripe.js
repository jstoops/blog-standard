import Cors from 'micro-cors';
import stripeInit from 'stripe';
import verifyStripe from '@webdeveducation/next-verify-stripe';
import clientPromise from '../../../lib/mongodb';
import { addPurchase, refundPurchase } from '../../../lib/tokens';

const cors = Cors({
  allowMethods: ['POST', 'HEAD'],
});

export const config = {
  api: {
    bodyParser: false,
  },
};

const stripe = stripeInit(process.env.STRIPE_SECRET_KEY);
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

const getDb = async () => (await clientPromise).db('blogstandard');

const handlePaidCheckout = async (session) => {
  const auth0Id = session.metadata?.sub;
  if (session.payment_status !== 'paid' || !session.payment_intent || !auth0Id) {
    return;
  }

  // The event doesn't say what was bought, so ask Stripe.
  const { line_items: lineItems } = await stripe.checkout.sessions.retrieve(
    session.id,
    { expand: ['line_items'] }
  );
  const [item, ...others] = lineItems.data;
  if (
    others.length > 0 ||
    item?.quantity !== 1 ||
    item.price?.id !== process.env.STRIPE_PRODUCT_PRICE_ID
  ) {
    console.warn('Payment is not for tokens, so none were added:', session.id);
    return;
  }

  await addPurchase(await getDb(), auth0Id, session.payment_intent);
};

const handleRefund = async (charge) => {
  // Stripe copies the payment's metadata to its charge.
  const auth0Id = charge.metadata?.sub;
  if (!charge.payment_intent || !auth0Id) {
    return;
  }
  // `refunded` is only true when the whole amount was given back.
  if (!charge.refunded) {
    console.warn('Part of a payment was refunded, so no tokens were taken:', charge.id);
    return;
  }

  await refundPurchase(await getDb(), auth0Id, charge.payment_intent);
};

const handler = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let event;
  try {
    event = await verifyStripe({
      req,
      stripe,
      endpointSecret,
    });
  } catch (error) {
    console.error('Webhook refused:', error.message);
    res.status(400).json({ error: 'Invalid signature' });
    return;
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      // For ways to pay that take longer than the checkout.
      case 'checkout.session.async_payment_succeeded':
        await handlePaidCheckout(event.data.object);
        break;
      case 'charge.refunded':
        await handleRefund(event.data.object);
        break;
      default:
        console.log('UNHANDLED EVENT: ', event.type);
    }
  } catch (error) {
    // Stripe sends the event again later when the answer isn't 2xx.
    console.error('Webhook failed:', event.id, error.message);
    res.status(500).json({ error: 'The event could not be handled' });
    return;
  }

  res.status(200).json({ received: true });
};

export default cors(handler);
