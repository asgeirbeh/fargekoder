#!/usr/bin/env node

/**
 * Loop Subscription MCP Server
 *
 * Provides comprehensive access to Loop Subscription's Admin and Storefront APIs
 * via the Model Context Protocol (MCP).
 *
 * Environment variables:
 *   LOOP_API_TOKEN - Required. Admin API token from Loop dashboard.
 *   LOOP_ACCESS_TOKEN - Optional. Storefront API access token for customer-scoped operations.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { LoopClient } from "./loop-client.js";

const server = new McpServer({
  name: "loop-subscription",
  version: "1.0.0",
});

function getClient(): LoopClient {
  const apiToken = process.env.LOOP_API_TOKEN;
  if (!apiToken) {
    throw new Error(
      "LOOP_API_TOKEN environment variable is required. Generate one at Loop Admin Portal > Settings > Manage API tokens."
    );
  }
  const accessToken = process.env.LOOP_ACCESS_TOKEN;
  return new LoopClient(apiToken, accessToken);
}

function formatResult(data: unknown): string {
  return JSON.stringify(data, null, 2);
}

// ==========================================
// ADMIN API - Subscription Tools
// ==========================================

server.tool(
  "get_subscription",
  "Get detailed subscription information by ID. Returns billing/delivery policies, line items, status, pricing, customer info, and more. Accepts Loop ID, loop-{id}, or shopify-{id} format.",
  {
    subscriptionId: z
      .string()
      .describe(
        "Subscription ID. Accepts: numeric ID (Loop internal), loop-{id}, or shopify-{id}"
      ),
  },
  async ({ subscriptionId }) => {
    const client = getClient();
    const result = await client.getSubscription(subscriptionId);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

server.tool(
  "list_subscriptions",
  "List all subscriptions with optional filters. Returns paginated results with subscription details including status, billing/delivery policies, line items, and pricing. Supports filtering by status and date ranges.",
  {
    status: z
      .string()
      .optional()
      .describe(
        "Filter by status: ACTIVE, PAUSED, CANCELLED, EXPIRED"
      ),
    updatedAtMin: z
      .string()
      .optional()
      .describe("Filter: updated after this ISO date"),
    updatedAtMax: z
      .string()
      .optional()
      .describe("Filter: updated before this ISO date"),
    createdAtMin: z
      .string()
      .optional()
      .describe("Filter: created after this ISO date"),
    createdAtMax: z
      .string()
      .optional()
      .describe("Filter: created before this ISO date"),
    cursor: z.string().optional().describe("Pagination cursor from previous response"),
    limit: z
      .number()
      .optional()
      .describe("Number of results per page (default varies by API)"),
  },
  async (params) => {
    const client = getClient();
    const result = await client.listSubscriptions(params);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

server.tool(
  "cancel_subscription",
  "Cancel an active or paused subscription. Optionally provide a cancellation reason and comment for tracking.",
  {
    subscriptionId: z
      .string()
      .describe("Subscription ID to cancel"),
    cancellationReason: z
      .string()
      .optional()
      .describe("Reason for cancellation"),
    cancellationComment: z
      .string()
      .optional()
      .describe("Additional comment about the cancellation"),
  },
  async ({ subscriptionId, ...rest }) => {
    const client = getClient();
    const result = await client.cancelSubscription(subscriptionId, rest);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

server.tool(
  "pause_subscription",
  "Pause an active subscription. Optionally set an auto-resume date.",
  {
    subscriptionId: z
      .string()
      .describe("Subscription ID to pause"),
    autoResumeDate: z
      .string()
      .optional()
      .describe("ISO date when the subscription should automatically resume"),
  },
  async ({ subscriptionId, autoResumeDate }) => {
    const client = getClient();
    const result = await client.pauseSubscription(
      subscriptionId,
      autoResumeDate ? { autoResumeDate } : undefined
    );
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

server.tool(
  "resume_subscription",
  "Resume a paused subscription to re-activate it.",
  {
    subscriptionId: z
      .string()
      .describe("Subscription ID to resume"),
  },
  async ({ subscriptionId }) => {
    const client = getClient();
    const result = await client.resumeSubscription(subscriptionId);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// ADMIN API - Customer Tools
// ==========================================

server.tool(
  "get_customer_by_email",
  "Look up a Loop Subscription customer by their email address. Returns customer details including name, Shopify ID, and subscription info.",
  {
    email: z.string().describe("Customer email address"),
  },
  async ({ email }) => {
    const client = getClient();
    const result = await client.getCustomerByEmail(email);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

server.tool(
  "get_customer_by_shopify_id",
  "Look up a Loop Subscription customer by their Shopify customer ID. Returns customer details including name, email, and subscription info.",
  {
    customerShopifyId: z.string().describe("Shopify customer ID"),
  },
  async ({ customerShopifyId }) => {
    const client = getClient();
    const result = await client.getCustomerByShopifyId(customerShopifyId);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

server.tool(
  "generate_session_token",
  "Generate a session token for a customer to enable Storefront API access. This is the first step in the Storefront API authentication flow. The session token can be exchanged for an access token.",
  {
    customerShopifyId: z
      .string()
      .describe("Shopify customer ID to generate session token for"),
  },
  async ({ customerShopifyId }) => {
    const client = getClient();
    const result = await client.generateSessionToken(customerShopifyId);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

server.tool(
  "send_login_link",
  "Send a customer portal login link to a customer via email. The customer will receive an email with a link to access their subscription management portal.",
  {
    email: z
      .string()
      .describe("Customer email to send the login link to"),
  },
  async ({ email }) => {
    const client = getClient();
    const result = await client.sendLoginLink(email);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// ADMIN API - Order Tools
// ==========================================

server.tool(
  "list_orders",
  "List all subscription orders with optional filters. Returns order details including status, financial status, customer ID, subscription ID, and more. Supports filtering by date range, subscription, and status.",
  {
    updatedAtMin: z
      .string()
      .optional()
      .describe("Filter: updated after this ISO date"),
    updatedAtMax: z
      .string()
      .optional()
      .describe("Filter: updated before this ISO date"),
    cursor: z.string().optional().describe("Pagination cursor"),
    limit: z.number().optional().describe("Number of results per page"),
    subscriptionId: z
      .string()
      .optional()
      .describe("Filter by subscription ID"),
    status: z.string().optional().describe("Filter by order status"),
    financialStatus: z
      .string()
      .optional()
      .describe("Filter by financial status (paid, pending, refunded, etc.)"),
  },
  async (params) => {
    const client = getClient();
    const result = await client.listOrders(params);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// ADMIN API - Activity Log Tools
// ==========================================

server.tool(
  "list_activity_logs",
  "List subscription activity logs - a chronological audit trail of events. Shows who did what, to which resource, when, from where, and with what outcome. Useful for monitoring, troubleshooting, compliance, and analytics.",
  {
    subscriptionId: z
      .string()
      .optional()
      .describe("Filter by subscription ID"),
    eventType: z
      .string()
      .optional()
      .describe(
        "Filter by event type (e.g., subscription.created, subscription.cancelled)"
      ),
    source: z
      .string()
      .optional()
      .describe("Filter by source of the event"),
    cursor: z.string().optional().describe("Pagination cursor"),
    limit: z.number().optional().describe("Number of results per page"),
    createdAtMin: z
      .string()
      .optional()
      .describe("Filter: created after this ISO date"),
    createdAtMax: z
      .string()
      .optional()
      .describe("Filter: created before this ISO date"),
  },
  async (params) => {
    const client = getClient();
    const result = await client.listActivityLogs(params);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// ADMIN API - Product / Selling Plan Tools
// ==========================================

server.tool(
  "get_selling_plan_groups",
  "Get all selling plan groups available for a specific product variant. Shows subscription options (intervals, discounts, etc.) that can be applied to the variant.",
  {
    variantShopifyId: z
      .string()
      .describe("Shopify product variant ID"),
  },
  async ({ variantShopifyId }) => {
    const client = getClient();
    const result = await client.getSellingPlanGroups(variantShopifyId);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// ADMIN API - Upgrade Profile Tools
// ==========================================

server.tool(
  "get_upgrade_profiles",
  "Get all applicable active upgrade profiles for a subscription. Shows available upgrade options that can be offered to the subscriber.",
  {
    subscriptionId: z
      .string()
      .describe("Subscription ID to get upgrade profiles for"),
  },
  async ({ subscriptionId }) => {
    const client = getClient();
    const result = await client.getUpgradeProfiles(subscriptionId);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// ADMIN API - Billing Attempt Tools
// ==========================================

server.tool(
  "list_billing_attempts",
  "List billing attempts with optional filters. Returns details about payment attempts for subscriptions including status, amounts, and timestamps.",
  {
    subscriptionId: z
      .string()
      .optional()
      .describe("Filter by subscription ID"),
    cursor: z.string().optional().describe("Pagination cursor"),
    limit: z.number().optional().describe("Number of results per page"),
    createdAtMin: z
      .string()
      .optional()
      .describe("Filter: created after this ISO date"),
    createdAtMax: z
      .string()
      .optional()
      .describe("Filter: created before this ISO date"),
  },
  async (params) => {
    const client = getClient();
    const result = await client.listBillingAttempts(params);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// STOREFRONT API - Auth Tools
// ==========================================

server.tool(
  "exchange_session_token",
  "Exchange a session token for an access token and refresh token. This is step 2 in the Storefront API auth flow. Returns both tokens needed for Storefront API calls.",
  {
    sessionToken: z
      .string()
      .describe("Session token obtained from generate_session_token"),
  },
  async ({ sessionToken }) => {
    const client = getClient();
    const result = await client.exchangeSessionToken(sessionToken);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

server.tool(
  "refresh_access_token",
  "Refresh an expired access token using a refresh token. Returns new access and refresh tokens. Access tokens expire after 4 days, refresh tokens after 30 days.",
  {
    refreshToken: z
      .string()
      .describe("Refresh token from previous auth exchange"),
  },
  async ({ refreshToken }) => {
    const client = getClient();
    const result = await client.refreshAccessToken(refreshToken);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// STOREFRONT API - Subscription Tools
// ==========================================

server.tool(
  "get_subscription_storefront",
  "Get subscription details in storefront/customer context. Requires LOOP_ACCESS_TOKEN. Returns subscription info scoped to the authenticated customer.",
  {
    subscriptionId: z.string().describe("Subscription ID"),
  },
  async ({ subscriptionId }) => {
    const client = getClient();
    const result = await client.getSubscriptionStorefront(subscriptionId);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

server.tool(
  "list_subscriptions_storefront",
  "List subscriptions for the authenticated customer (storefront context). Requires LOOP_ACCESS_TOKEN.",
  {
    status: z
      .string()
      .optional()
      .describe("Filter by status: ACTIVE, PAUSED, CANCELLED, EXPIRED"),
    cursor: z.string().optional().describe("Pagination cursor"),
    limit: z.number().optional().describe("Number of results per page"),
  },
  async (params) => {
    const client = getClient();
    const result = await client.listSubscriptionsStorefront(params);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// STOREFRONT API - Payment Method Tools
// ==========================================

server.tool(
  "list_payment_methods",
  "List all saved payment methods for the authenticated customer. Returns card details, wallets, and metadata. Requires LOOP_ACCESS_TOKEN.",
  {},
  async () => {
    const client = getClient();
    const result = await client.listPaymentMethods();
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

server.tool(
  "update_payment_method",
  "Change the payment method for a specific subscription. Requires LOOP_ACCESS_TOKEN.",
  {
    subscriptionId: z.string().describe("Subscription ID"),
    paymentMethodId: z.string().describe("New payment method ID"),
  },
  async ({ subscriptionId, paymentMethodId }) => {
    const client = getClient();
    const result = await client.updatePaymentMethod(
      subscriptionId,
      paymentMethodId
    );
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// STOREFRONT API - Frequency & Scheduling Tools
// ==========================================

server.tool(
  "update_subscription_frequency",
  "Update the billing/delivery frequency for a subscription. Can change interval type (WEEK, MONTH, DAY) and count. Requires LOOP_ACCESS_TOKEN.",
  {
    subscriptionId: z.string().describe("Subscription ID"),
    sellingPlanId: z.string().optional().describe("Selling plan ID to switch to"),
    billingInterval: z
      .string()
      .optional()
      .describe("Billing interval: WEEK, MONTH, DAY"),
    billingIntervalCount: z
      .number()
      .optional()
      .describe("Number of billing intervals"),
    deliveryInterval: z
      .string()
      .optional()
      .describe("Delivery interval: WEEK, MONTH, DAY"),
    deliveryIntervalCount: z
      .number()
      .optional()
      .describe("Number of delivery intervals"),
  },
  async ({ subscriptionId, ...rest }) => {
    const client = getClient();
    const result = await client.updateFrequency(subscriptionId, rest);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

server.tool(
  "reschedule_billing_date",
  "Reschedule the next billing date for a subscription. Requires LOOP_ACCESS_TOKEN.",
  {
    subscriptionId: z.string().describe("Subscription ID"),
    nextBillingDate: z
      .string()
      .describe("New next billing date in ISO format (e.g., 2025-03-15)"),
  },
  async ({ subscriptionId, nextBillingDate }) => {
    const client = getClient();
    const result = await client.rescheduleBillingDate(
      subscriptionId,
      nextBillingDate
    );
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// STOREFRONT API - Cancellation & Benefits Tools
// ==========================================

server.tool(
  "apply_cancellation_offer",
  "Apply a cancellation offer to try to retain a subscriber who wants to cancel. Requires LOOP_ACCESS_TOKEN.",
  {
    subscriptionId: z.string().describe("Subscription ID"),
    offerId: z.string().describe("Cancellation offer ID to apply"),
  },
  async ({ subscriptionId, offerId }) => {
    const client = getClient();
    const result = await client.applyCancellationOffer(
      subscriptionId,
      offerId
    );
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

server.tool(
  "log_benefit_action",
  "Log a customer's acceptance or rejection of a subscription benefit. Requires LOOP_ACCESS_TOKEN.",
  {
    subscriptionId: z.string().describe("Subscription ID"),
    benefitId: z.string().describe("Benefit ID"),
    action: z
      .enum(["accept", "reject"])
      .describe("Whether the customer accepted or rejected the benefit"),
  },
  async ({ subscriptionId, benefitId, action }) => {
    const client = getClient();
    const result = await client.logBenefitAction(subscriptionId, {
      benefitId,
      action,
    });
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// STOREFRONT API - Bundle Tools
// ==========================================

server.tool(
  "create_bundle_transaction",
  "Finalize bundle selections for a subscription bundle. Submit the chosen product variants and quantities. Requires LOOP_ACCESS_TOKEN.",
  {
    bundleId: z.string().describe("Bundle ID"),
    selections: z
      .array(
        z.object({
          variantId: z.string().describe("Shopify variant ID"),
          quantity: z.number().describe("Quantity of this variant"),
        })
      )
      .describe("Array of selected variants with quantities"),
  },
  async ({ bundleId, selections }) => {
    const client = getClient();
    const result = await client.createBundleTransaction(bundleId, {
      selections,
    });
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// STOREFRONT API - Line Item Tools
// ==========================================

server.tool(
  "add_line_item",
  "Add a product to an existing subscription. Specify the variant and quantity. Requires LOOP_ACCESS_TOKEN.",
  {
    subscriptionId: z.string().describe("Subscription ID"),
    variantId: z.string().describe("Shopify product variant ID to add"),
    quantity: z.number().describe("Quantity to add"),
    sellingPlanId: z
      .string()
      .optional()
      .describe("Selling plan ID for the new line item"),
  },
  async ({ subscriptionId, ...rest }) => {
    const client = getClient();
    const result = await client.addLineItem(subscriptionId, rest);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

server.tool(
  "remove_line_item",
  "Remove a product line item from a subscription. Requires LOOP_ACCESS_TOKEN.",
  {
    subscriptionId: z.string().describe("Subscription ID"),
    lineItemId: z.string().describe("Line item ID to remove"),
  },
  async ({ subscriptionId, lineItemId }) => {
    const client = getClient();
    const result = await client.removeLineItem(subscriptionId, lineItemId);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

server.tool(
  "update_line_item",
  "Update the quantity of a line item on a subscription. Requires LOOP_ACCESS_TOKEN.",
  {
    subscriptionId: z.string().describe("Subscription ID"),
    lineItemId: z.string().describe("Line item ID to update"),
    quantity: z.number().describe("New quantity"),
  },
  async ({ subscriptionId, lineItemId, quantity }) => {
    const client = getClient();
    const result = await client.updateLineItem(subscriptionId, lineItemId, {
      quantity,
    });
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// STOREFRONT API - Shipping Address Tools
// ==========================================

server.tool(
  "update_shipping_address",
  "Update the shipping/delivery address on a subscription. Requires LOOP_ACCESS_TOKEN.",
  {
    subscriptionId: z.string().describe("Subscription ID"),
    address1: z.string().describe("Street address line 1"),
    address2: z.string().optional().describe("Street address line 2"),
    city: z.string().describe("City"),
    province: z.string().optional().describe("Province/state name"),
    provinceCode: z.string().optional().describe("Province/state code"),
    country: z.string().describe("Country name"),
    countryCode: z.string().optional().describe("Country code (e.g., US, NO)"),
    zip: z.string().describe("Postal/zip code"),
    firstName: z.string().optional().describe("Recipient first name"),
    lastName: z.string().optional().describe("Recipient last name"),
    phone: z.string().optional().describe("Phone number"),
    company: z.string().optional().describe("Company name"),
  },
  async ({ subscriptionId, ...address }) => {
    const client = getClient();
    const result = await client.updateShippingAddress(
      subscriptionId,
      address
    );
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// STOREFRONT API - Discount Tools
// ==========================================

server.tool(
  "apply_discount",
  "Apply a discount code to a subscription. Requires LOOP_ACCESS_TOKEN.",
  {
    subscriptionId: z.string().describe("Subscription ID"),
    discountCode: z.string().describe("Discount code to apply"),
  },
  async ({ subscriptionId, discountCode }) => {
    const client = getClient();
    const result = await client.applyDiscount(subscriptionId, discountCode);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

server.tool(
  "remove_discount",
  "Remove a discount from a subscription. Requires LOOP_ACCESS_TOKEN.",
  {
    subscriptionId: z.string().describe("Subscription ID"),
  },
  async ({ subscriptionId }) => {
    const client = getClient();
    const result = await client.removeDiscount(subscriptionId);
    return { content: [{ type: "text", text: formatResult(result) }] };
  }
);

// ==========================================
// Start the server
// ==========================================

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Loop Subscription MCP server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
