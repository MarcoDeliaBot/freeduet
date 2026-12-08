import {
  doublePrecision,
  index,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { users } from "./core";
import { jsonb } from "./json";

/**
 * Dax's paper ledger (docs/design/dax-markets.md section 4, docs/M1_PLAN.md D309).
 *
 * One row per `paper_order` call that got as far as a decision: a simulated fill, or a refusal that says
 * why. The money is simulated and lives only here: nothing in this table is an exchange account, and no
 * row ever reached one. Cash, positions, the equity curve and the numbers are computed from these rows.
 *
 * Every row is one person's and one member's (`owner_user_id`, `member_bot_id`). `inputs` holds what the
 * member said it had read, with the times it gave, as it said them (not checked: the server's own
 * observation is `observed_price` and `observed_at`). `model` and `engine` are the model and engine that
 * answered, when the server knows them; today it does not, so they are null and `answered_by_note` says so.
 */
export const paperLedger = pgTable(
  "paper_ledger",
  {
    id: text("id").primaryKey(),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    memberBotId: text("member_bot_id").notNull(),
    /** "filled" or "refused". */
    status: text("status").notNull(),
    /** Why a refused order was refused; null when filled. */
    refusal: text("refusal"),
    instrument: text("instrument").notNull(),
    /** "buy" or "sell"; for a refusal, as the member wrote it. */
    side: text("side").notNull(),
    quantity: doublePrecision("quantity").notNull(),
    /** When the call reached the server: the moment of the decision. */
    decidedAt: timestamp("decided_at", { withTimezone: true }).notNull(),
    /** The first price the server itself read after `decided_at`. Null for a refusal made before a read. */
    observedPrice: doublePrecision("observed_price"),
    observedAt: timestamp("observed_at", { withTimezone: true }),
    /** Observed price with slippage: what the simulated order was filled at. */
    fillPrice: doublePrecision("fill_price"),
    slippageRate: doublePrecision("slippage_rate"),
    feeRate: doublePrecision("fee_rate"),
    /** Quote currency (USDT) paid as fee. */
    fee: doublePrecision("fee"),
    /** quantity * fill price, before the fee. */
    notional: doublePrecision("notional"),
    /** The member's own words for the decision (the debate in short, the exit). Capped. */
    decisionNote: text("decision_note").notNull().default(""),
    inputs: jsonb("inputs").notNull().default({ lines: [] }),
    model: text("model"),
    engine: text("engine"),
    answeredByNote: text("answered_by_note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("paper_ledger_person_idx").on(
      table.ownerUserId,
      table.memberBotId,
      table.decidedAt,
    ),
  ],
);
