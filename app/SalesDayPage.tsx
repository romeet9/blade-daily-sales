"use client";

import { useState } from "react";
import { Icon } from "./icons";
import { Topbar } from "./chrome";
import { AskDialog, Num, StatusIcon, type Ask } from "./salesParts";
import { buildAgain, dayById, downloadCsv, hasFigures, int, journalLines, money, nameOf, plural, pullAgain, statusOf, transactions, useSales, viewOf } from "./salesDays";

/* One day of one channel's sales: its orders and refunds, the journal they make, and where the money is
   (Figma · Daily sales, one screen per state). */

type TabKey = "all" | "orders" | "refunds" | "journal";
const r2 = (v: number) => Math.round(v * 100) / 100;

export function SalesDayPage({ dayId, onOpenDailySales, sidebarHidden, toggleSidebar }: {
  dayId: string; onOpenDailySales: () => void; sidebarHidden: boolean; toggleSidebar: () => void;
}) {
  const s = useSales();
  const [tab, setTab] = useState<TabKey>("all");
  const [starred, setStarred] = useState(false);
  const [ask, setAsk] = useState<Ask["kind"] | null>(null);
  const d = dayById(dayId);

  const bar = (label: string, actions?: React.ReactNode) => (
    <Topbar sidebarHidden={sidebarHidden} toggleSidebar={toggleSidebar}
      crumbs={[{ icon: Icon.o2c, label: "Order to cash", cls: "je" }, { icon: Icon.chart, label: "Daily sales", cls: "je", onClick: onOpenDailySales }, { icon: Icon.bank, label, cls: "je" }]}
      starred={starred} onStar={() => setStarred((v) => !v)} more={[{ label: "Pull again from the platform", onClick: pullAgain }]}>
      {actions}
    </Topbar>
  );
  const blank = (title: string, text: string) => (
    <div className="ds-empty"><span>{Icon.bank}</span><h2>{title}</h2><p>{text}</p></div>
  );
  if (!d) return <main className="main ds">{bar("Day not found")}{blank("No sales for this day", "This day isn’t in Daily sales.")}</main>;

  const st = statusOf(d, s), v = viewOf(d, s), built = hasFigures(d);
  const tx = transactions(d), orders = tx.filter((t) => t.kind === "Order"), refunds = tx.filter((t) => t.kind === "Refund");
  const shown = tab === "orders" ? orders : tab === "refunds" ? refunds : tx;
  const journal = built ? journalLines(d) : { lines: [], total: 0 };
  const sum = (k: "sales" | "discount" | "shipping" | "tax" | "amount") => r2(shown.reduce((t, x) => t + x[k], 0));

  const exportDay = () => downloadCsv(`daily-sales-${d.id}.csv`, tab === "journal" && built
    ? [["Line", "Account", "What happened", "Records", "Debit", "Credit"], ...journal.lines.map((l) => [l.n, l.account, l.what, l.records, l.debit ?? "", l.credit ?? ""])]
    : [["Transaction", "Type", "What happened", "Sales", "Discount", "Shipping", "Tax", "Amount"], ...shown.map((t) => [t.id, t.kind, t.what, t.sales, t.discount, t.shipping, t.tax, t.amount])]);

  const details: [string, React.ReactNode][] = [
    ["Status", <span key="s" className={`ds-status ${v.status.tone}`}>{built && <StatusIcon mark={v.status.mark} />}{v.status.label}</span>],
    ...(built ? [["Platform total", v.platform] as [string, React.ReactNode], ["Paid out in", v.paidOut] as [string, React.ReactNode], ["Journal", v.journal] as [string, React.ReactNode]]
      : [["Journal", v.journal] as [string, React.ReactNode], ["Paid out in", v.paidOut] as [string, React.ReactNode]]),
  ];
  const flow: [string, number][] = [["Sales", d.sales], ["Discounts", d.discounts], ["Shipping", d.shipping], ["Tax", d.tax], ["Refunds", d.refunds], [d.other ? "Fees and other" : "Fees", r2(d.fees + d.other)], ["Payout", r2(d.net + d.fees + d.other)]];
  const tabs: [TabKey, string][] = [["all", `All ${int(tx.length)}`], ["orders", `Orders ${int(orders.length)}`], ["refunds", `Refunds ${int(refunds.length)}`], ["journal", "Journal"]];

  return (
    <main className="main ds">
      {bar(nameOf(d), <>
        <button className="btn" onClick={exportDay}>{Icon.upload}Export</button>
        {st === "ready" && <><button className="btn" onClick={() => setAsk("sendback")}>Send back</button><button className="btn primary" onClick={() => setAsk("post")}>Post to NetSuite</button></>}
        {(st === "posted" || st === "bank") && <button className="btn" onClick={() => setAsk("reverse")}>Reverse</button>}
        {(st === "sentback" || st === "reversed") && <button className="btn primary" onClick={() => buildAgain(d.id)}>Build again</button>}
        {st === "mismatch" && <button className="btn primary" onClick={pullAgain}>Work out again</button>}
        {st === "correction" && <button className="btn primary" onClick={() => setAsk("correct")}>Post correction</button>}
      </>)}

      <div className="ds-day">
        <div className="ds-left">
          {v.empty ? blank(v.empty.title, v.empty.text) : (
            <>
              <div className="ds-bar">
                <div className="vtabs" role="tablist" aria-label="What to show">
                  {tabs.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} className={`vtab${tab === k ? " on" : ""}`} onClick={() => setTab(k)}>{label}</button>)}
                </div>
              </div>
              <div className="ds-scroll" key={tab}>
                {tab === "journal" ? (
                  <div className="ds-table">
                    <div className="ds-row jrn ds-thead">{["Line", "Account", "What happened", "Records", "Debit", "Credit"].map((h, i) => <div key={h} className={`ds-td${i > 3 ? " r" : ""}`}>{h}</div>)}</div>
                    <div className="ds-rows">
                      {journal.lines.map((l) => (
                        <div className="ds-row jrn" key={l.n}>
                          <div className="ds-td muted">{l.n}</div><div className={`ds-td${l.credit ? " indent" : ""}`}><span className="cut" title={l.account}>{l.account}</span></div>
                          <div className="ds-td muted"><span className="cut">{l.what}</span></div><div className="ds-td muted">{l.records}</div>
                          <Num v={l.debit} /><Num v={l.credit} />
                        </div>
                      ))}
                    </div>
                    <div className="ds-row jrn ds-total"><div className="ds-td lead" style={{ gridColumn: "span 4" }}>Journal total</div><Num v={journal.total} strong /><Num v={journal.total} strong /></div>
                  </div>
                ) : (
                  <div className="ds-table">
                    <div className="ds-row txn ds-thead">{["Transaction", "Type", "What happened", "Sales", "Discount", "Shipping", "Tax", "Amount"].map((h, i) => <div key={h} className={`ds-td${i > 2 ? " r" : ""}`}>{h}</div>)}</div>
                    <div className="ds-rows">
                      {shown.map((t, i) => (
                        <div className="ds-row txn" key={i}>
                          <div className="ds-td"><span className="cut" title={t.id}>{t.id}</span></div><div className="ds-td muted">{t.kind}</div><div className="ds-td muted"><span className="cut">{t.what}</span></div>
                          <Num v={t.sales} /><Num v={t.discount} /><Num v={t.shipping} /><Num v={t.tax} /><Num v={t.amount} />
                        </div>
                      ))}
                    </div>
                    <div className="ds-row txn ds-total">
                      <div className="ds-td lead" style={{ gridColumn: "span 2" }}>{tab === "all" ? "Net sales" : "Total"}</div><div className="ds-td">{plural(shown.length, "line")}</div>
                      <Num v={sum("sales")} /><Num v={sum("discount")} /><Num v={sum("shipping")} /><Num v={sum("tax")} /><Num v={sum("amount")} strong />
                    </div>
                  </div>
                )}
              </div>
              <p className="ds-note">{v.note}</p>
            </>
          )}
        </div>

        <aside className="ds-side" aria-label="Details">
          <section className="ds-card">
            <h2>Day details</h2>
            <dl>{details.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
          </section>
          {built && (
            <section className="ds-card">
              <h2>From sales to payout</h2>
              <dl className="sums">{flow.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{money(x)}</dd></div>)}</dl>
            </section>
          )}
          {v.steps && (
            <section className="ds-card">
              <h2>Steps<span>{v.steps.filter((x) => x.mark === "done").length} of 5 done</span></h2>
              <ol>
                {v.steps.map((x, i) => (
                  <li key={x.title}><StatusIcon mark={x.mark} size={14} /><div><b>{x.title}</b><small>{x.detail}</small></div>{i === 0 && <em>This page</em>}</li>
                ))}
              </ol>
            </section>
          )}
        </aside>
      </div>
      {ask && <AskDialog ask={{ kind: ask, days: [d] }} onClose={() => setAsk(null)} />}
    </main>
  );
}
