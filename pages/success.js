import { auth0 } from '../lib/auth0';
import { AppLayout } from '../components/AppLayout';
import { getAppProps } from '../utils/getAppProps';

export default function Success() {
  const handleClick = async () => {
    await fetch(`/api/addTokens`, {
      method: 'POST',
    });
  };
  return (
    <div>
      <h1>Thank you for your purchase</h1>
    </div>
  );
}

Success.getLayout = function getLayout(page, pageProps) {
  return <AppLayout {...pageProps}>{page}</AppLayout>;
};

export const getServerSideProps = auth0.withPageAuthRequired({
  async getServerSideProps(ctx) {
    const props = await getAppProps(ctx);
    return {
      props,
    };
  },
});
