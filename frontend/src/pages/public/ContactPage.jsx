import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, MessageSquareText } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { contactApi } from '../../api/contactApi';
import { contactSchema } from '../../utils/validators';
import { applyServerErrors } from '../../utils/format';
import Button from '../../components/common/Button';
import Input, { Textarea } from '../../components/common/Input';
import { toast } from 'sonner';

export default function ContactPage() {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', subject: '', message: '' },
  });

  const submit = async (values) => {
    try {
      const response = await contactApi.send(values);
      toast.success(response.message);
      reset();
    } catch (error) {
      applyServerErrors(error, setError);
      toast.error(error.message);
    }
  };

  return (
    <div className="container-page py-12 md:py-16">
      <header className="mx-auto max-w-2xl text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-blue-50 text-primary">
          <MessageSquareText size={24} aria-hidden="true" />
        </span>
        <p className="mt-4 font-semibold tracking-wide text-primary uppercase">Contact us</p>
        <h1 className="mt-2 text-4xl">How can we help?</h1>
        <p className="mt-4 text-muted-foreground">
          Send our team a message about the store or an order. Include your order number if your
          question is about a purchase.
        </p>
      </header>

      <div className="mx-auto mt-10 grid max-w-5xl gap-6 md:grid-cols-[minmax(0,1fr)_300px]">
        <Card className="p-6 sm:p-8">
          <form onSubmit={handleSubmit(submit)} className="space-y-5" noValidate>
            <Input
              label="Your name"
              autoComplete="name"
              error={errors.name?.message}
              {...register('name')}
            />
            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Subject"
              error={errors.subject?.message}
              {...register('subject')}
            />
            <Textarea
              label="Message"
              rows={6}
              error={errors.message?.message}
              {...register('message')}
            />
            <Button type="submit" loading={isSubmitting} className="w-full sm:w-auto">
              Send message
            </Button>
          </form>
        </Card>
        <Card className="h-fit gap-4 bg-gray-50 p-6">
          <span className="flex size-10 items-center justify-center rounded-lg bg-white text-primary shadow-sm">
            <Mail size={20} aria-hidden="true" />
          </span>
          <h2 className="text-xl">Order support</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            After placing an order, we send a confirmation to the email address you provided. You
            can also use this form and include your order number so we can find the right purchase.
          </p>
          <p className="border-t pt-4 text-sm text-muted-foreground">
            Shipping is Rs 250, with free delivery on orders over Rs 5,000. Cash on delivery is
            available.
          </p>
        </Card>
      </div>
    </div>
  );
}
