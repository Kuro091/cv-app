import Head from 'next/head';
import { PortfolioLayout } from '../components/PortfolioLayout';
import { useEffect } from 'react';
import { useGTMDispatch } from '@elgorditosalsero/react-gtm-hook';
import Router from 'next/router';

export default function Home() {
  const sendDataToGTM = useGTMDispatch();

  useEffect(() => {
    const handleRouteChange = (url: string) => {
      // gtag.pageview(url);
      sendDataToGTM({
        event: 'pageview',
        pagePath: url,
      });
    };

    Router.events.on('routeChangeComplete', handleRouteChange);
    return () => {
      Router.events.off('routeChangeComplete', handleRouteChange);
    };
  }, [sendDataToGTM]);

  return (
    <>
      <Head>
        <title>MinhLC - Full-Stack Developer</title>
        <meta name='description' content='MinhLC - Full-Stack Developer specializing in React, Next.js, Node.js, and modern web technologies' />
        <meta name='viewport' content='width=device-width, height=device-height, initial-scale=1' />
        <link rel='icon' href='/favicon.ico' />
      </Head>
      <PortfolioLayout />
    </>
  );
}
