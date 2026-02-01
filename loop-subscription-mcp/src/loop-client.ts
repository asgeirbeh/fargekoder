/**
 * Loop Subscription API Client
 *
 * Supports both Admin API and Storefront API endpoints.
 * Base URL: https://api.loopsubscriptions.com
 */

const BASE_URL = "https://api.loopsubscriptions.com";
const ADMIN_PREFIX = "/admin/2023-10";
const STOREFRONT_PREFIX = "/storefront/2023-10";

interface RequestOptions {
  method?: string;
  body?: Record<string, unknown>;
  params?: Record<string, string | number | boolean | undefined>;
}

export class LoopClient {
  private apiToken: string;
  private accessToken?: string;

  constructor(apiToken: string, accessToken?: string) {
    this.apiToken = apiToken;
    this.accessToken = accessToken;
  }

  setAccessToken(token: string) {
    this.accessToken = token;
  }

  private buildUrl(
    path: string,
    params?: Record<string, string | number | boolean | undefined>
  ): string {
    const url = new URL(path, BASE_URL);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== "") {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  private async adminRequest<T>(
    path: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const { method = "GET", body, params } = options;
    const url = this.buildUrl(`${ADMIN_PREFIX}${path}`, params);

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-Loop-Token": this.apiToken,
    };

    const fetchOptions: RequestInit = { method, headers };
    if (body) {
      fetchOptions.body = JSON.stringify(body);
    }

    const response = await fetch(url, fetchOptions);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        `Loop Admin API error ${response.status}: ${JSON.stringify(data)}`
      );
    }

    return data as T;
  }

  private async storefrontRequest<T>(
    path: string,
    options: RequestOptions = {}
  ): Promise<T> {
    if (!this.accessToken) {
      throw new Error(
        "Access token required for Storefront API. Use generateSessionToken + exchangeSessionToken first."
      );
    }

    const { method = "GET", body, params } = options;
    const url = this.buildUrl(`${STOREFRONT_PREFIX}${path}`, params);

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${this.accessToken}`,
    };

    const fetchOptions: RequestInit = { method, headers };
    if (body) {
      fetchOptions.body = JSON.stringify(body);
    }

    const response = await fetch(url, fetchOptions);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        `Loop Storefront API error ${response.status}: ${JSON.stringify(data)}`
      );
    }

    return data as T;
  }

  // ==========================================
  // ADMIN API - Subscriptions
  // ==========================================

  /**
   * Get subscription details by ID.
   * Accepts: Loop ID, loop-{id}, or shopify-{id}
   */
  async getSubscription(subscriptionId: string) {
    return this.adminRequest(`/subscription/${subscriptionId}`);
  }

  /**
   * List subscriptions with optional filters.
   */
  async listSubscriptions(filters?: {
    status?: string;
    updatedAtMin?: string;
    updatedAtMax?: string;
    createdAtMin?: string;
    createdAtMax?: string;
    cursor?: string;
    limit?: number;
  }) {
    const params: Record<string, string | number | boolean | undefined> = {};
    if (filters) {
      if (filters.status) params.status = filters.status;
      if (filters.updatedAtMin) params.updatedAtMin = filters.updatedAtMin;
      if (filters.updatedAtMax) params.updatedAtMax = filters.updatedAtMax;
      if (filters.createdAtMin) params.createdAtMin = filters.createdAtMin;
      if (filters.createdAtMax) params.createdAtMax = filters.createdAtMax;
      if (filters.cursor) params.cursor = filters.cursor;
      if (filters.limit) params.limit = filters.limit;
    }
    return this.adminRequest("/subscription", { params });
  }

  /**
   * Cancel a subscription.
   */
  async cancelSubscription(
    subscriptionId: string,
    data?: {
      cancellationReason?: string;
      cancellationComment?: string;
    }
  ) {
    return this.adminRequest(`/subscription/${subscriptionId}/cancel`, {
      method: "POST",
      body: data as Record<string, unknown>,
    });
  }

  /**
   * Pause a subscription.
   */
  async pauseSubscription(
    subscriptionId: string,
    data?: {
      autoResumeDate?: string;
    }
  ) {
    return this.adminRequest(`/subscription/${subscriptionId}/pause`, {
      method: "POST",
      body: data as Record<string, unknown>,
    });
  }

  /**
   * Resume a subscription.
   */
  async resumeSubscription(subscriptionId: string) {
    return this.adminRequest(`/subscription/${subscriptionId}/resume`, {
      method: "POST",
    });
  }

  // ==========================================
  // ADMIN API - Customers
  // ==========================================

  /**
   * Get customer by email.
   */
  async getCustomerByEmail(email: string) {
    return this.adminRequest("/customer", {
      params: { email },
    });
  }

  /**
   * Get customer by Shopify ID.
   */
  async getCustomerByShopifyId(customerShopifyId: string) {
    return this.adminRequest(`/customer/${customerShopifyId}`);
  }

  /**
   * Generate a session token for Storefront API authentication.
   */
  async generateSessionToken(customerShopifyId: string) {
    return this.adminRequest<{ sessionToken: string }>(
      `/customer/${customerShopifyId}/sessionToken`,
      {
        method: "POST",
      }
    );
  }

  /**
   * Send a customer portal login link via email.
   */
  async sendLoginLink(email: string) {
    return this.adminRequest("/customer/sendLoginLink", {
      method: "POST",
      body: { email },
    });
  }

  // ==========================================
  // ADMIN API - Orders
  // ==========================================

  /**
   * List all subscription orders with optional filters.
   */
  async listOrders(filters?: {
    updatedAtMin?: string;
    updatedAtMax?: string;
    cursor?: string;
    limit?: number;
    subscriptionId?: string;
    status?: string;
    financialStatus?: string;
  }) {
    const params: Record<string, string | number | boolean | undefined> = {};
    if (filters) {
      if (filters.updatedAtMin) params.updatedAtMin = filters.updatedAtMin;
      if (filters.updatedAtMax) params.updatedAtMax = filters.updatedAtMax;
      if (filters.cursor) params.cursor = filters.cursor;
      if (filters.limit) params.limit = filters.limit;
      if (filters.subscriptionId)
        params.subscriptionId = filters.subscriptionId;
      if (filters.status) params.status = filters.status;
      if (filters.financialStatus)
        params.financialStatus = filters.financialStatus;
    }
    return this.adminRequest("/order", { params });
  }

  // ==========================================
  // ADMIN API - Activity Logs
  // ==========================================

  /**
   * List subscription activity logs (audit trail).
   */
  async listActivityLogs(filters?: {
    subscriptionId?: string;
    eventType?: string;
    source?: string;
    cursor?: string;
    limit?: number;
    createdAtMin?: string;
    createdAtMax?: string;
  }) {
    const params: Record<string, string | number | boolean | undefined> = {};
    if (filters) {
      if (filters.subscriptionId)
        params.subscriptionId = filters.subscriptionId;
      if (filters.eventType) params.eventType = filters.eventType;
      if (filters.source) params.source = filters.source;
      if (filters.cursor) params.cursor = filters.cursor;
      if (filters.limit) params.limit = filters.limit;
      if (filters.createdAtMin) params.createdAtMin = filters.createdAtMin;
      if (filters.createdAtMax) params.createdAtMax = filters.createdAtMax;
    }
    return this.adminRequest("/activityLog", { params });
  }

  // ==========================================
  // ADMIN API - Products / Selling Plans
  // ==========================================

  /**
   * Get selling plan groups for a product variant.
   */
  async getSellingPlanGroups(variantShopifyId: string) {
    return this.adminRequest(
      `/productVariant/${variantShopifyId}/sellingPlanGroup`
    );
  }

  // ==========================================
  // ADMIN API - Upgrade Profiles
  // ==========================================

  /**
   * Get upgrade profiles applicable to a subscription.
   */
  async getUpgradeProfiles(subscriptionId: string) {
    return this.adminRequest(`/subscription/${subscriptionId}/upgrade`);
  }

  // ==========================================
  // ADMIN API - Billing Attempts
  // ==========================================

  /**
   * List billing attempts with optional filters.
   */
  async listBillingAttempts(filters?: {
    subscriptionId?: string;
    cursor?: string;
    limit?: number;
    createdAtMin?: string;
    createdAtMax?: string;
  }) {
    const params: Record<string, string | number | boolean | undefined> = {};
    if (filters) {
      if (filters.subscriptionId)
        params.subscriptionId = filters.subscriptionId;
      if (filters.cursor) params.cursor = filters.cursor;
      if (filters.limit) params.limit = filters.limit;
      if (filters.createdAtMin) params.createdAtMin = filters.createdAtMin;
      if (filters.createdAtMax) params.createdAtMax = filters.createdAtMax;
    }
    return this.adminRequest("/billingAttempt", { params });
  }

  // ==========================================
  // STOREFRONT API - Auth
  // ==========================================

  /**
   * Exchange a session token for access + refresh tokens.
   */
  async exchangeSessionToken(sessionToken: string) {
    const url = this.buildUrl(`${STOREFRONT_PREFIX}/auth/token`);
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionToken }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(
        `Loop Auth error ${response.status}: ${JSON.stringify(data)}`
      );
    }
    return data as { accessToken: string; refreshToken: string };
  }

  /**
   * Refresh an access token using a refresh token.
   */
  async refreshAccessToken(refreshToken: string) {
    const url = this.buildUrl(`${STOREFRONT_PREFIX}/auth/token/refresh`);
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(
        `Loop Auth refresh error ${response.status}: ${JSON.stringify(data)}`
      );
    }
    return data as { accessToken: string; refreshToken: string };
  }

  // ==========================================
  // STOREFRONT API - Subscriptions
  // ==========================================

  /**
   * Get subscription details (storefront context / customer-scoped).
   */
  async getSubscriptionStorefront(subscriptionId: string) {
    return this.storefrontRequest(`/subscription/${subscriptionId}`);
  }

  /**
   * List customer subscriptions (storefront context).
   */
  async listSubscriptionsStorefront(filters?: {
    status?: string;
    cursor?: string;
    limit?: number;
  }) {
    const params: Record<string, string | number | boolean | undefined> = {};
    if (filters) {
      if (filters.status) params.status = filters.status;
      if (filters.cursor) params.cursor = filters.cursor;
      if (filters.limit) params.limit = filters.limit;
    }
    return this.storefrontRequest("/subscription", { params });
  }

  // ==========================================
  // STOREFRONT API - Payment Methods
  // ==========================================

  /**
   * List all saved payment methods for the customer.
   */
  async listPaymentMethods() {
    return this.storefrontRequest("/paymentMethod");
  }

  /**
   * Update the payment method for a subscription.
   */
  async updatePaymentMethod(
    subscriptionId: string,
    paymentMethodId: string
  ) {
    return this.storefrontRequest(
      `/subscription/${subscriptionId}/paymentMethod`,
      {
        method: "PUT",
        body: { paymentMethodId },
      }
    );
  }

  // ==========================================
  // STOREFRONT API - Subscription Management
  // ==========================================

  /**
   * Update subscription delivery/billing frequency.
   */
  async updateFrequency(
    subscriptionId: string,
    data: {
      sellingPlanId?: string;
      billingInterval?: string;
      billingIntervalCount?: number;
      deliveryInterval?: string;
      deliveryIntervalCount?: number;
    }
  ) {
    return this.storefrontRequest(
      `/subscription/${subscriptionId}/frequency`,
      {
        method: "PUT",
        body: data as Record<string, unknown>,
      }
    );
  }

  /**
   * Reschedule the next billing date for a subscription.
   */
  async rescheduleBillingDate(
    subscriptionId: string,
    nextBillingDate: string
  ) {
    return this.storefrontRequest(
      `/subscription/${subscriptionId}/reschedule`,
      {
        method: "POST",
        body: { nextBillingDate },
      }
    );
  }

  /**
   * Apply a cancellation offer to retain the subscriber.
   */
  async applyCancellationOffer(
    subscriptionId: string,
    offerId: string
  ) {
    return this.storefrontRequest(
      `/subscription/${subscriptionId}/cancellationOffer`,
      {
        method: "POST",
        body: { offerId },
      }
    );
  }

  /**
   * Log acceptance or rejection of a subscription benefit.
   */
  async logBenefitAction(
    subscriptionId: string,
    data: {
      benefitId: string;
      action: "accept" | "reject";
    }
  ) {
    return this.storefrontRequest(
      `/subscription/${subscriptionId}/benefitAction`,
      {
        method: "POST",
        body: data as Record<string, unknown>,
      }
    );
  }

  // ==========================================
  // STOREFRONT API - Bundles
  // ==========================================

  /**
   * Create a bundle transaction (finalize bundle choices).
   */
  async createBundleTransaction(
    bundleId: string,
    data: {
      selections: Array<{
        variantId: string;
        quantity: number;
      }>;
    }
  ) {
    return this.storefrontRequest(`/bundle/${bundleId}/transaction`, {
      method: "POST",
      body: data as Record<string, unknown>,
    });
  }

  // ==========================================
  // STOREFRONT API - Line Items
  // ==========================================

  /**
   * Add a product line item to a subscription.
   */
  async addLineItem(
    subscriptionId: string,
    data: {
      variantId: string;
      quantity: number;
      sellingPlanId?: string;
    }
  ) {
    return this.storefrontRequest(
      `/subscription/${subscriptionId}/lineItem`,
      {
        method: "POST",
        body: data as Record<string, unknown>,
      }
    );
  }

  /**
   * Remove a line item from a subscription.
   */
  async removeLineItem(subscriptionId: string, lineItemId: string) {
    return this.storefrontRequest(
      `/subscription/${subscriptionId}/lineItem/${lineItemId}`,
      {
        method: "DELETE",
      }
    );
  }

  /**
   * Update a line item quantity on a subscription.
   */
  async updateLineItem(
    subscriptionId: string,
    lineItemId: string,
    data: { quantity: number }
  ) {
    return this.storefrontRequest(
      `/subscription/${subscriptionId}/lineItem/${lineItemId}`,
      {
        method: "PUT",
        body: data as Record<string, unknown>,
      }
    );
  }

  // ==========================================
  // STOREFRONT API - Shipping Address
  // ==========================================

  /**
   * Update shipping address on a subscription.
   */
  async updateShippingAddress(
    subscriptionId: string,
    address: {
      address1: string;
      address2?: string;
      city: string;
      province?: string;
      provinceCode?: string;
      country: string;
      countryCode?: string;
      zip: string;
      firstName?: string;
      lastName?: string;
      phone?: string;
      company?: string;
    }
  ) {
    return this.storefrontRequest(
      `/subscription/${subscriptionId}/shippingAddress`,
      {
        method: "PUT",
        body: address as Record<string, unknown>,
      }
    );
  }

  // ==========================================
  // STOREFRONT API - Discount
  // ==========================================

  /**
   * Apply a discount code to a subscription.
   */
  async applyDiscount(subscriptionId: string, discountCode: string) {
    return this.storefrontRequest(
      `/subscription/${subscriptionId}/discount`,
      {
        method: "POST",
        body: { discountCode },
      }
    );
  }

  /**
   * Remove a discount from a subscription.
   */
  async removeDiscount(subscriptionId: string) {
    return this.storefrontRequest(
      `/subscription/${subscriptionId}/discount`,
      {
        method: "DELETE",
      }
    );
  }
}
