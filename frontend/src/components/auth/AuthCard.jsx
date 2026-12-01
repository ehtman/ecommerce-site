/**
 * src/components/auth/AuthCard.jsx – the centred box around login/register/reset forms.
 *
 * WHAT: a shadcn/ui Card with a title, an optional subtitle and the form inside.
 */
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';

export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className="container-page flex justify-center py-12">
      <Card className="w-full max-w-md gap-6 py-6 sm:py-8">
        <CardHeader className="px-6 sm:px-8">
          <h1 className="text-2xl">{title}</h1>
          {subtitle && <CardDescription>{subtitle}</CardDescription>}
        </CardHeader>
        <CardContent className="px-6 sm:px-8">{children}</CardContent>
      </Card>
    </div>
  );
}
