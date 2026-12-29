export type ContractName = "creditPool" | "inputVoucher" | "harvestSettlement";

/** Error codes, in the same order as each contract's `#[contracterror]` enum. */
export const CONTRACT_ERRORS: Record<ContractName, Record<number, string>> = {
  creditPool: {
    1: "The voucher contract is already connected to this pool.",
    2: "The pool is not connected to a voucher contract yet.",
    3: "Amount must be greater than zero.",
    4: "You are trying to withdraw more shares than you own.",
    5: "The pool does not have enough free funds right now. Money is lent out until harvest, or other funders are waiting for theirs.",
    6: "This deposit is too small to mint any shares.",
    7: "Repayment is larger than the amount lent out.",
    8: "The repayment has not arrived in the pool.",
    9: "The pool lost all its funds and cannot take deposits.",
    10: "These shares are worth nothing right now, so there is nothing to wait for.",
    11: "This withdrawal was already paid or cancelled.",
    12: "The cooperative has not put enough of its own money in reserve to lend more.",
    13: "The reserve can only go down while no money is lent out.",
  },
  inputVoucher: {
    1: "The settlement contract is already connected.",
    2: "The settlement contract is not connected yet.",
    3: "Amount must be greater than zero.",
    4: "This dealer is not approved by the cooperative.",
    5: "This farmer has no credit line.",
    6: "This credit line has expired.",
    7: "This purchase is more than the credit left on the line.",
    8: "The farmer still owes on the previous season.",
    9: "Repayment is larger than the farmer's debt.",
    10: "Interest rate is above the 50% cap.",
    11: "Expiry date must be in the future.",
    12: "This is more than one farmer is allowed to borrow.",
    13: "This dealer has already received the most allowed in 30 days.",
    14: "Nothing is waiting for the guardian to confirm.",
    15: "This debt is not due yet, so it cannot be written off.",
    16: "A due date can only be moved later.",
  },
  harvestSettlement: {
    1: "Amount must be greater than zero.",
    2: "Lot not found.",
    3: "This lot is no longer open.",
    4: "This lot has no deliveries.",
    5: "This lot already has the maximum of 200 farmers.",
    6: "Levy is above the 20% cap.",
    7: "This lot has not been paid by the buyer yet.",
    8: "The lot total changed since you opened this page. Check the new total before you pay.",
    9: "There is no money waiting for this account.",
    10: "This farmer has no delivery in this lot.",
  },
};

/** Codes 100 and up come from the admin controls that all three contracts share. */
export const GOVERNANCE_ERRORS: Record<number, string> = {
  100: "The cooperative has paused this action. Withdrawals, repayments and payouts still work.",
  101: "No admin transfer is waiting to be accepted.",
  102: "No upgrade is scheduled.",
  103: "The upgrade notice period has not ended yet.",
};

export class ContractError extends Error {
  constructor(
    public readonly contract: ContractName | undefined,
    public readonly code: number | undefined,
    message: string,
    public readonly raw: string,
  ) {
    super(message);
    this.name = "ContractError";
  }
}

/**
 * Turn a simulation error string into a readable error. Soroban reports contract errors as
 * `Error(Contract, #N)`.
 */
export function decodeContractError(raw: string, contract?: ContractName): ContractError {
  const m = /Error\(Contract, #(\d+)\)/.exec(raw);
  if (!m?.[1]) return new ContractError(contract, undefined, shorten(raw), raw);
  const code = Number(m[1]);
  const known = GOVERNANCE_ERRORS[code] ?? (contract ? CONTRACT_ERRORS[contract][code] : undefined);
  return new ContractError(contract, code, known ?? `Contract error #${code}`, raw);
}

/** True when the deployed contract is older than the SDK and does not have the function yet. */
export function isMissingFunction(e: unknown): boolean {
  return e instanceof ContractError && /Error\(WasmVm, MissingValue\)/.test(e.raw);
}

function shorten(raw: string): string {
  const first = raw.split("\n")[0] ?? raw;
  return first.length > 200 ? `${first.slice(0, 200)}…` : first;
}
