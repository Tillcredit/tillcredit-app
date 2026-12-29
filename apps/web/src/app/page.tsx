import Link from "next/link";
import type { ReactNode } from "react";
import { DailyMoney } from "@/components/DailyMoney";
import { PoolStats } from "@/components/PoolStats";

const steps = [
  {
    who: "Funder",
    what: "An NGO, lender or savings group puts stablecoin into the credit pool and receives pool shares.",
  },
  {
    who: "Cooperative",
    what: "Approves local agro-dealers and opens a season credit line for each member farmer.",
  },
  {
    who: "Farmer",
    what: "Buys seed and fertilizer at an approved dealer. The pool pays the dealer directly. The money cannot go anywhere else.",
  },
  {
    who: "Cooperative",
    what: "At harvest, records how many kilograms each farmer delivered into a lot sold to one buyer at one price.",
  },
  {
    who: "Buyer",
    what: "Pays the whole lot in one transaction.",
  },
  {
    who: "Contract",
    what: "For each farmer: takes the cooperative levy, repays the farmer's debt to the pool, and sends the rest to the farmer.",
  },
];

export default function Home(): ReactNode {
  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold text-soil md:text-4xl">Farm-input credit that repays itself from the harvest.</h1>
        <p className="max-w-3xl text-lg text-ink/80">
          Smallholder farmers need seed and fertilizer months before they have income. TillCredit lets a funder lend
          into a pool, lets farmers spend that credit only at approved agro-dealers, and repays the pool automatically
          when the cooperative sells the harvest.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/demo/" className="rounded-md bg-soil px-4 py-2 font-medium text-white hover:bg-soil-dark">
            Try it on testnet
          </Link>
          <Link href="/pool/" className="rounded-md border border-soil px-4 py-2 font-medium text-soil">
            Fund the pool
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Live pool (Stellar testnet)</h2>
        <PoolStats />
      </section>

      <DailyMoney />

      <section className="grid gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold">The problem</h2>
          <p className="text-ink/80">
            UNDP estimates the smallholder financing gap at about <strong>$106 billion</strong>, with only around a
            third of credit demand met by formal lenders. Input loans paid out as cash often get spent on other needs,
            and many government input subsidy schemes lose vouchers to people they were not meant for.
          </p>
          <p className="text-xs text-ink/70">
            Sources: UNDP, <em>Climate Capital: Financing Adaptation Pathways for Smallholder Farmers</em> (2024); 3ie
            Systematic Review 41, <em>Agricultural input subsidies</em>.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold">Why Stellar</h2>
          <ul className="list-disc pl-5 text-ink/80">
            <li>Soroban contracts enforce where credit can be spent and the order of repayment.</li>
            <li>Stablecoins on Stellar, plus anchors that let dealers cash out to local currency.</li>
            <li>Fees well under a cent, so a 20 kg delivery is still worth recording.</li>
            <li>Passkey smart wallets hold tokens without trustlines, which suits first-time users.</li>
          </ul>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">How it works</h2>
        <ol className="grid gap-3 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={i} className="rounded-lg border border-soil/15 bg-white p-4">
              <div className="text-sm font-semibold text-soil">
                {i + 1}. {s.who}
              </div>
              <p className="mt-1 text-sm text-ink/80">{s.what}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-lg border border-soil/15 bg-white p-5">
        <h2 className="text-xl font-semibold">Worked example</h2>
        <p className="mt-2 text-ink/80">
          A farmer has a 300 TUSDC line at 8%. They buy 250 TUSDC of fertilizer, so they owe 270. At harvest they deliver
          900 kg of maize at 0.45 per kg: 405.00 gross. The cooperative levy (2%) is 8.10. The pool gets 270.00 back. The
          farmer receives <strong>126.90</strong>. The pool earned 20 on 250 lent, and every funder&apos;s shares are
          worth a little more.
        </p>
      </section>
    </div>
  );
}
