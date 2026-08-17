import { ProReviewOrder, ProfessionalBrief, PaymentStatus, ReviewStatus } from '../src/types.js';

export class ProReviewStore {
  private orders: Map<string, ProReviewOrder> = new Map();
  private briefs: Map<string, ProfessionalBrief> = new Map();

  constructor() {
    // Store starts empty with zero fake personas or canned reviews.
  }

  public saveBrief(brief: ProfessionalBrief): void {
    this.briefs.set(brief.id, brief);
  }

  public getBrief(briefId: string): ProfessionalBrief | undefined {
    return this.briefs.get(briefId);
  }

  public createOrder(params: {
    briefId: string;
    tier: 'express_review' | 'bespoke_consultation';
    price?: number;
    currency?: string;
    userNotes?: string;
    stripeSessionId?: string;
  }): ProReviewOrder {
    const orderId = `ord-${Date.now().toString().slice(-6)}`;
    const price = params.tier === 'bespoke_consultation' ? 75 : 25;

    const order: ProReviewOrder = {
      id: orderId,
      briefId: params.briefId,
      createdAt: new Date().toISOString(),
      tier: params.tier,
      price,
      currency: params.currency || 'GBP',
      paymentStatus: params.stripeSessionId ? 'CHECKOUT_CREATED' : 'NOT_STARTED',
      reviewStatus: 'QUEUED',
      stripeSessionId: params.stripeSessionId,
      userNotes: params.userNotes || '',
    };

    this.orders.set(orderId, order);
    return order;
  }

  public markPaymentConfirmed(orderId: string, paymentIntentId: string): ProReviewOrder | null {
    const order = this.orders.get(orderId);
    if (!order) return null;

    order.paymentStatus = 'PAID';
    order.stripePaymentIntentId = paymentIntentId;
    order.reviewStatus = 'QUEUED';
    this.orders.set(orderId, order);
    return order;
  }

  public getOrders(): ProReviewOrder[] {
    return Array.from(this.orders.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public getOrder(orderId: string): ProReviewOrder | undefined {
    return this.orders.get(orderId);
  }

  public submitStylistFeedback(params: {
    orderId: string;
    answersToQuestions: Record<string, string>;
    overallVerdict: string;
    alterationRecommendations: string[];
    stylingNotes: string;
    signOffName: string;
  }): ProReviewOrder {
    const order = this.orders.get(params.orderId);
    if (!order) {
      throw new Error(`Order ${params.orderId} not found in store.`);
    }

    order.reviewStatus = 'COMPLETED';
    order.stylistFeedback = {
      submittedAt: new Date().toISOString(),
      answersToQuestions: params.answersToQuestions,
      overallVerdict: params.overallVerdict,
      alterationRecommendations: params.alterationRecommendations,
      stylingNotes: params.stylingNotes,
      signOffName: params.signOffName,
    };

    this.orders.set(params.orderId, order);
    return order;
  }
}
