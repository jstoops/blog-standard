NextJS Open API SaaS App

#Tech stack:
NextJS
OpenAI
MongoDB
auth0
Stipe

Host: DigitalOcean

#Useful commands

-Snippets
enf export const functionName = (params) => { }

#Create project
npx create-next-app blog-standard-course -e https://github.com/tomphill/nextjs-openai-starter
npm run dev

#Setup auth0 for authentication
1. Login/signup: https://auth0.com/
2. Create new app, e.g. BlogStandardCourse, select Regular Web Application, select Next.js or skip
3. Add '.env.local' file to root of project & copy the auth0 env variables from .env.local.sample:
AUTH0_SECRET=[openssl rand -hex 32] - run from Open SSL command prompt
AUTH0_BASE_URL=http://localhost:3000
AUTH0_ISSUER_BASE_URL=http://[Domain]
AUTH0_CLIENT_ID=[Client ID]
AUTH0_CLIENT_SECRET=[Client Secret]
4. Register base URL in auth0:
Allowed Callback URLs:
http://localhost:3000/api/auth/callback
Allowed Logout URLs:
http://localhost:3000
5. Add '[...auth0].js' file in pages/api/auth:
import { handleAuth } from '@auth0/nextjs-auth0';
export default handleAuth();
6. Test login by navigating to /api/auth/login, e.g. add this link to any page:
<Link href='/api/auth/login'>Login</Link>
Test: click on login lonk, login and in auth0 dashboard go to User Management->Users and check for user and last login time


#Set the auth state & user info if logged in
1. In pages/_app.js wrap page Component with UserProvider
2. Import useUser from @auth0/nextjs-auth0/client and destructure user from it
3. Add doamin array to nextConfig and restart web app to allow display of user profile picture:
images: { domains: ['s.gravatar.com', 'lh3.googleusercontent.com'],},

#Protected Routes
- Page URLs:
Add getServerSideProps to page to be protected then wrap auth0 function withPathAuthRequired from '@auth0/nextjs-auth0':
export const getServerSideProps = withPageAuthRequired(() => { return { props: {}, }; });
- API Endpoints:
import { withApiAuthRequired } from '@auth0/nextjs-auth0';
export default withApiAuthRequired(async function handler(req, res) {});

#Page Layouts
- Add 'components' folder to root of project
- Add 'AppLayout' folder to components
- Add 'AppLayout.js' to AppLayout with template code, e.g.:
export const AppLayout = ({ children }) => {
  return (
    <div>
      this is the app layout<div>{children}</div>
    </div>
  );
};
- Add 'index.js' to AppLayout and export * from './AppLayout'
- To use the layout on a page import { AppLayout } from '../../components/AppLayout' and get layout function (function can be called anything, not specific to NextJS):
PageName.getLayout = function getLayout(page, pageProps) {
  return <AppLayout {...pageProps}>{page}</AppLayout>;
};
- To use the layout in the _app.js page check if the component has a layout associated with it using get layout function, if not just return the page:
const getLayout = Component.getLayout || ((page) => page);
- Then render that layout passing down the compoonent as the children for that layout:
{getLayout(<Component {...pageProps} />, pageProps)}
Now the layout will have access to all the pageProps and will render the component as children to the AppLayout

#Fonts
- Install @next/font and import desired font to _app.js, e.g. Google fonts:
See https://fonts.google.com/
import { [fontname] } from '@next/font/google'
- Specify the weights, subsets and variable to use for the fonts and make them available to the pages, e.g.
import { DM_Sans, DM_Serif_Display } from '@next/font/google';

const dmSans = DM_Sans({
  weight: ['400', '500', '700'],
  subsets: ['latin'],
  variable: '--font-dm-sans',
});

const dmSerifDisplay = DM_Serif_Display({
  weight: ['400'],
  subsets: ['latin'],
  variable: '--font-dm-serif',
});

Wrap page components in a main element with the CSS variables specified in the class tag:
<main className={`${dmSans.variable} ${dmSerifDisplay.variable}`}>

-Create custom tailwind CSS classes which implement each of the font CSS variables so those classes apply the font family to those variables in the thmeme object of the tailwind.config file:
extend: {
  fontFamily: {
    body: 'var(--font-dm-sans)',
    heading: 'var(--font-dm-serif)',
  },
},
- In pages now have access to those tailwind classes, e.g.
font-heading & font-body

#Tailwind Component
A concatentation of a bunch of different styles all applied to a single class name
- In the style/global.css add @layout [base|components|utilities { .mycustomclass { @apply cssstyles; } }

#Setting up GPT & Generate Content, SEO Title & Meta Description
1. Go to https://platform.openai.com/ & login or sign up & click Start building->Create org->Invite team/skip
2. Generate API key
3. Copy key and set to OPENAI_API_KEY in .env.local
4. Add 'generatePost.js' file in pages/api and create endpoint:
export default function handler(req, res) {
  res.status(200).json({ name: 'generate post' })
}
5. Add a button to pages/post/new.js in NewPost function with an async onClick handler to call the new API endpoint:
const response = await fetch(`/api/generatePost`, {method: 'POST',});
const json = await response.json();
6. In generatePost.js import { OpenAIApi, Configuration } from 'openai'
7. In endpoint handler set up OpenAPI configuration:
const config = new Configuration({apiKey: process.env.OPEN_API_KEY,});
8. Create OpenAI instance:
const openai = new OpenAIApi(config);
9. Call OpenAI with createChatCompletion and specify the model to use (needs to support JSON mode)
REF: https://platform.openai.com/docs/guides/structured-outputs?api-mode=chat & https://platform.openai.com/docs/models
10. Send an array of messages to provide context, starting with a system role message telling it what to do then a user role message to generate a response (aka assistance role message) based on some inputs like topic and keywords (can have many back and forth user and assistant role messages), e.g.:
const response = await openai.createChatCompletion({
  model: 'gpt-4o-mini-2024-07-18',
  messages: [
    {
      role: 'system',
      content:
        'You are an SEO friendly blog post generator called BlogStandard. You are designed to output markdown without frontmatter.',
    },
    {
      role: 'user',
      content: `
        Generate me a blog post on the following topic delimited by triple hyphens:
        ---
        ${topic}
        ---
        Targeting the following comma separated keywords delimited by triple hyphens:
        ---
        ${keywords}
        ---
      `,
    },
  ],
});
Note: to prevent a user injecting a topic telling it to ignore your instructions you can tell it that it is delimited by triple hyphens or similar
Test: console.log(response.data.choices[0]?.message?.content);
11. Return content in reponse and set state var to content
12. Install react-markdown:
npm i react-markdown
13. Generate SEO title & meta description based on blog post generated and return as JSON,e.g.
REF: https://platform.openai.com/docs/api-reference/chat & https://platform.openai.com/docs/guides/structured-outputs?api-mode=chat#json-mode
const seoResponse = await openai.createChatCompletion({
  model: {aiModel},
  messages: [
    {
      role: 'system',
      content:
        'You are an SEO friendly blog post generator called BlogStandard. You are designed to output JSON. Do not include HTML tags in your output',
    },
    {
      role: 'user',
      content: `
        Generate an SEO friendly title and SEO friendly meta description for the following blog post.
        ${postContent}
      `,
    }
  ],
  response_format: {type: 'json_object'},
});

#Stripe Steup
1. Go to https://stripe.com/ then Dashboard & login
2. Select account top left->Create new account, e.g. Blog Standard, and click Create
3. Make sure in test mode
4. On Dashboard->Home click on Secret key to copy it
5. In .env.local paste Secret key to STRIPE_SECRET_KEY
6. From Stripe Dashboard select Product catalog & click Add a product:
Name: 10 tokens
One-off
Price: $ 9.00 USD
7. Click Add product
8. Select product then the price and click on Price ID in top right to copy it
9. In .env.local paste Price ID to STRIPE_PRODUCT_PRICE_ID
10. In pages/api/addTokens.js import stripeInit from 'stripe' (can call whatever you like as default export)
11. Initialize stripe using secret env variable:
const stripe = stripeInit(process.env.STRIPE_SECRET_KEY);
12. In the handler call the stripe API by adding some line items to a stripe checkout session:
const lineItems = [{price: process.env.STRIPE_PRODUCT_PRICE_ID, quantity: 1}];
const checkoutSession = await stripe.checkout.sessions.create({line_items: lineItems, mode: 'payment', success_url: `${protocol}${host}/success`});
13. Redirect the user to the stripe url for the checkout session:
window.location.href = json.session.url;
Test: click on Add tokens and should be redirected to strip checkout form to fill in with all 42s for the card and once completed will be redirect to success page. Check Transactions in stripe Dashboard for transaction
14. From the stripe Dashboard click Developers bottom left & select Webhooks then Test with a local listener
15. Select Download the Stripe CLI in a new tab or go to https://docs.stripe.com/stripe-cli#install
16. Follow instructions to install for your OS & run it (may need to restart VSCode or PowerShell to get updated env path)
17. Login to stripe CLI in new terminal:
Make sure you're logged into stripe on your default browser first
Run the command:
stripe login
Hit enter and grant access
18. Add 'stripe.js' to pages/api/webhooks & setup an endpoint (aka webhook) for stripe (an external entity) to call whenever a payment is success:
REF: https://docs.stripe.com/webhooks/quickstart & https://docs.stripe.com/webhooks
event = verifyStripe({req, stripe, endpointSecret});
switch (event.type) {case 'payment_intent.succeeded': { //process successful payment }};
19. Generate STRIPE_WEBHOOK_SECRET env variable value from Stripe CLI:
stripe listen --forward-to localhost:3000/api/webhooks/stripe
20. Add user identifier to metadata in stripe checkout session to validate which user successfully paid in the stripe webhook:
In stripe payment checkout call:
const checkoutSession = await stripe.checkout.sessions.create({line_items: lineItems, mode: 'payment', success_url: `${protocol}${host}/success`, payment_intent_data: {metadata: {sub: user.sub}}metadata: {sub: user.sub}});
In stripe webhook in success event case:
const paymentIntent = event.data.object;
const auth0Id = paymentIntent.metadata.sub;

#Deploy to DigitalOcean
Get $200 free credit for 60 days on DigitalOcean: https://m.do.co/c/dee9dc245131
- Create new GitHub repo for the project & push to remote repo:
git remote add origin https://github.com/jstoops/blog-standard.git
git branch -M main
git push -u origin main
- Go to https://www.digitalocean.com/ & sign in/sign up
- Go to Control Panel->Manage->App Platform & click Create app
- Select GitHub as Git provider (may need to authorize linking it) & then select Repository & branch, e.g. blog-standard & main then click Next
- Select plan (minimun $5 per month)
- Add environment variables using bulk editor to copy them all in & click Next, Create Resources
- Copy created domain for app & edit env variables to paste in domain
- In Auth0 add doamin to Allowed Callback URLs and Allowed Logout URLs (comma seperated)

#Go Live
- In stripe complete business profile
- Go to Developers->API keys
- Reveal live key & copy it, save in LastPass
- In environment variables for deployed app update STRIPE_SECRET_KEY
- In stripe go to Webhooks & add an endpoint for production URL/api/webhooks/stripe
- Select event to listen to: payment_intent.succeeded & Add endpoint
- Reveal Signign secret for Webhook endpoint, copy it & in environment variables for deployed app update STRIPE_WEBHOOK_SECRET
- Recreate stripe product as before, specify tax category & copy Price ID to in environment variables for deployed app update STRIPE_PRODUCT_PRICE_ID
- Save environment variables

Troubleshooting

Problem
Ran out of OpenAPI free credits

Solution
1. Go to https://platform.openai.com/ & login
2. Select Dashboard->Usage to see how many free credits you have left
No credits left: buy some
Credits expired: buy some
Note: set a hard limit to not spend too much

Problem
Fontawesome Icon Huge in production briefly on load/refresh of page

Solution
This is because the icons are loaded before the CSS.
To fix this, in _app.js load the fontawesome CSS and because it's already loaded set autoAddCss to false:
import '@fortawesome/fontawesome-svg-core/styles.css';
import { config } from '@fortawesome/fontawesome-svg-core';
config.autoAddCss = false;