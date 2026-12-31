import '../styles/globals.css';
import { UserProvider } from '@auth0/nextjs-auth0/client';
import localFont from 'next/font/local';
import '@fortawesome/fontawesome-svg-core/styles.css';
import { config } from '@fortawesome/fontawesome-svg-core';
import { PostsProvider } from '../context/postsContext';
config.autoAddCss = false;

const dmSans = localFont({
  src: '../fonts/DMSans.woff2',
  weight: '100 1000',
  variable: '--font-dm-sans',
});

const dmSerifDisplay = localFont({
  src: '../fonts/DMSerifDisplay-Regular.woff2',
  weight: '400',
  variable: '--font-dm-serif',
  adjustFontFallback: 'Times New Roman',
});

function MyApp({ Component, pageProps }) {
  const getLayout = Component.getLayout || ((page) => page);
  return (
    <UserProvider>
      <PostsProvider>
        <main
          className={`${dmSans.variable} ${dmSerifDisplay.variable} font-body`}
        >
          {getLayout(<Component {...pageProps} />, pageProps)}
        </main>
      </PostsProvider>
    </UserProvider>
  );
}

export default MyApp;
