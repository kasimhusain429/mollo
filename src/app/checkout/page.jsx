import Checkout from '@/components/checkout/Checkout';

export const metadata = {
  title: 'Checkout',
  description: 'Choose pickup or delivery, pick a time and send your order to the shop.',
  robots: { index: false },
};

export default function CheckoutPage() {
  return <Checkout />;
}
