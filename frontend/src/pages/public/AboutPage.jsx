import { Link } from 'react-router-dom';
import { BadgeCheck, Banknote, Truck } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { buttonVariants } from '@/components/ui/button';
import { cn } from 'cn';

const VALUES = [
  {
    icon: BadgeCheck,
    title: 'Thoughtful selection',
    text: 'A straightforward shop experience helps you find the products you need with clear details and pricing.',
  },
  {
    icon: Truck,
    title: 'Delivery across Pakistan',
    text: 'Shipping is Rs 250, and delivery is free on orders over Rs 5,000.',
  },
  {
    icon: Banknote,
    title: 'Pay on delivery',
    text: 'Cash on delivery is available, so you can pay when your order arrives.',
  },
];

export default function AboutPage() {
  return (
    <div className="container-page py-12 md:py-16">
      <section className="mx-auto max-w-3xl text-center">
        <p className="font-semibold tracking-wide text-primary uppercase">About ShopEase</p>
        <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">
          Everyday shopping, made easier.
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
          ShopEase is built around a simple idea: finding products, understanding the total, and
          getting an order delivered should feel clear from the first click to the front door.
        </p>
        <Link to="/shop" className={cn(buttonVariants({ size: 'lg' }), 'mt-8')}>
          Explore the shop
        </Link>
      </section>

      <section className="mt-14 grid gap-5 md:mt-20 md:grid-cols-3" aria-label="Our values">
        {VALUES.map(({ icon: Icon, title, text }) => (
          <Card key={title} className="gap-3 p-6">
            <span className="flex size-11 items-center justify-center rounded-xl bg-blue-50 text-primary">
              <Icon size={22} aria-hidden="true" />
            </span>
            <h2 className="text-xl">{title}</h2>
            <p className="leading-relaxed text-muted-foreground">{text}</p>
          </Card>
        ))}
      </section>

      <section className="mt-12 rounded-2xl bg-gray-900 px-6 py-10 text-center text-white md:mt-16 md:px-12">
        <h2 className="text-2xl">Here to help at every step</h2>
        <p className="mx-auto mt-3 max-w-xl text-gray-300">
          Have a question about an order or the store? Get in touch and we’ll help point you in the
          right direction.
        </p>
        <Link
          to="/contact"
          className={cn(
            buttonVariants({ variant: 'outline', size: 'lg' }),
            'mt-6 border-white/50 bg-transparent text-white hover:bg-white/10 hover:text-white',
          )}
        >
          Contact us
        </Link>
      </section>
    </div>
  );
}
