import { Request, Response, NextFunction } from 'express';
import Stripe from 'stripe';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';

const stripeSecret = process.env.STRIPE_SECRET_KEY || 'your_stripe_secret_key';
const stripe = new Stripe(stripeSecret, { apiVersion: '2025-02-24.acacia' as any });

const PREMIUM_PRICE_ID = process.env.STRIPE_PREMIUM_PRICE_ID || 'price_placeholder';

// POST /api/stripe/checkout
export const createCheckoutSession = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY === 'your_stripe_secret_key') {
      res.json({
        success: false,
        message: 'Stripe is not configured. Add your STRIPE_SECRET_KEY to enable payments.',
        isPlaceholder: true,
      });
      return;
    }

    const userId = req.user.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { subscription: true },
    });

    if (!user) throw new AppError('User not found.', 404);
    let customerId = user.subscription?.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name,
        metadata: { userId: user.id },
      });
      customerId = customer.id;

      await prisma.subscription.upsert({
        where: { userId: user.id },
        update: { stripeCustomerId: customerId },
        create: {
          userId: user.id,
          stripeCustomerId: customerId,
          status: 'inactive',
        },
      });
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [
        {
          price: PREMIUM_PRICE_ID,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${process.env.CLIENT_URL || 'http://localhost:3000'}/dashboard?payment=success`,
      cancel_url: `${process.env.CLIENT_URL || 'http://localhost:3000'}/pricing?payment=cancelled`,
      metadata: { userId: user.id },
    });

    res.json({ success: true, url: session.url, sessionId: session.id });
  } catch (err) {
    next(err);
  }
};

// POST /api/stripe/webhook
export const handleWebhook = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const sig = req.headers['stripe-signature'] as string;
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET || '');
  } catch (err: any) {
    res.status(400).json({ error: `Webhook error: ${err.message}` });
    return;
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;

        if (userId) {
          await prisma.user.update({
            where: { id: userId },
            data: { role: 'ADMIN' },
          });
          await prisma.subscription.upsert({
            where: { userId },
            update: {
              status: 'active',
              currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            },
            create: {
              userId,
              status: 'active',
              currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            },
          });
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const sub = await prisma.subscription.findFirst({
          where: { stripeCustomerId: invoice.customer as string },
        });

        if (sub) {
          await prisma.subscription.update({
            where: { id: sub.id },
            data: { status: 'past_due' },
          });
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const sub = await prisma.subscription.findFirst({
          where: { stripeCustomerId: subscription.customer as string },
        });

        if (sub) {
          await prisma.subscription.update({
            where: { id: sub.id },
            data: { status: 'cancelled' },
          });
          await prisma.user.update({
            where: { id: sub.userId },
            data: { role: 'USER' },
          });
        }
        break;
      }
    }

    res.json({ received: true });
  } catch (err) {
    next(err);
  }
};

// GET /api/stripe/status
export const getSubscriptionStatus = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { subscription: true },
    });

    if (!user) throw new AppError('User not found.', 404);

    res.json({
      success: true,
      subscription: {
        role: user.role.toLowerCase(),
        status: user.subscription?.status || 'none',
        endDate: user.subscription?.currentPeriodEnd,
        isPremium: user.role === 'ADMIN',
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/stripe/portal
export const createPortalSession = async (req: any, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user.id;
    const sub = await prisma.subscription.findUnique({ where: { userId } });

    if (!sub || !sub.stripeCustomerId) throw new AppError('No subscription found.', 400);

    const session = await stripe.billingPortal.sessions.create({
      customer: sub.stripeCustomerId,
      return_url: `${process.env.CLIENT_URL || 'http://localhost:3000'}/dashboard/profile`,
    });

    res.json({ success: true, url: session.url });
  } catch (err) {
    next(err);
  }
};
