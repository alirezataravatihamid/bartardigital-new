"use client";
import { useEffect, useState } from "react";
import {
  autoPricingRules,
  autoPricingStatus,
  catalogOptions,
  createAutoPricingRule,
  deleteAutoPricingRule,
  runAutoPricingRule,
  settingsGroup,
  updateAutoPricingRule,
  updateSettings,
  type AutoPricingRuleRow,
  type CatalogOptions,
} from "@/lib/api";

type RuleForm = {
  id?: string;
  name: string;
  category_id: string;
  category_key: string;
  buy_sources: string;
  sell_sources: string;
  competition_percentage: number;
  profit_multiplier: number;
  stock_quantity: number;
  interval_minutes: number;
  disable_when_unpriced: boolean;
  is_active: boolean;
  profit_ranges: string;
};
const empty: RuleForm = {
  name: "موبایل",
  category_id: "",
  category_key: "mobile",
  buy_sources: "digikala,technolife",
  sell_sources: "digikala,technolife",
  competition_percentage: 0.25,
  profit_multiplier: 100,
  stock_quantity: 1,
  interval_minutes: 30,
  disable_when_unpriced: true,
  is_active: true,
  profit_ranges: '[{"min":0,"max":5000000,"profit":500000,"type":"fixed"}]',
};
export default function AutoPricingPage() {
  const [rules, setRules] = useState<AutoPricingRuleRow[]>([]);
  const [opts, setOpts] = useState<CatalogOptions>({
    categories: [],
    brands: [],
  });
  const [form, setForm] = useState<RuleForm>(empty);
  const [baseUrl, setBaseUrl] = useState("");
  const [statusUrl, setStatusUrl] = useState("");
  const [token, setToken] = useState("");
  const [batch, setBatch] = useState(50);
  const [msg, setMsg] = useState("");
  const load = () =>
    Promise.all([
      autoPricingRules(),
      catalogOptions(),
      settingsGroup("pricing"),
    ])
      .then(([r, o, s]) => {
        setRules(r);
        setOpts(o);
        setBaseUrl(String(s["pricing.dalga_base_url"] || ""));
        setStatusUrl(String(s["pricing.dalga_status_url"] || ""));
        setToken(String(s["pricing.dalga_token"] || ""));
        setBatch(Number(s["pricing.batch_limit"] || 50));
      })
      .catch((e: unknown) =>
        setMsg(
          e instanceof Error ? e.message : "دریافت تنظیمات قیمت انجام نشد.",
        ),
      );
  useEffect(() => {
    void load();
  }, []);
  const saveGlobal = async () => {
    await updateSettings([
      { key: "pricing.dalga_base_url", value: baseUrl },
      { key: "pricing.dalga_status_url", value: statusUrl },
      { key: "pricing.dalga_token", value: token },
      { key: "pricing.batch_limit", value: batch },
    ]);
    setMsg("تنظیمات سرویس قیمت ذخیره شد.");
  };
  const payload = () => ({
    ...form,
    category_id: form.category_id || null,
    buy_sources: form.buy_sources
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
    sell_sources: form.sell_sources
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
    profit_ranges: JSON.parse(form.profit_ranges || "[]"),
  });
  const saveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (form.id) await updateAutoPricingRule(form.id, payload());
      else await createAutoPricingRule(payload());
      setForm(empty);
      setMsg("قانون قیمت‌گذاری ذخیره شد.");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "فرمت قانون نامعتبر است.");
    }
  };
  const edit = (r: AutoPricingRuleRow) =>
    setForm({
      id: r.id,
      name: r.name,
      category_id: r.category_id || "",
      category_key: r.category_key,
      buy_sources: (r.buy_sources || []).join(","),
      sell_sources: (r.sell_sources || []).join(","),
      competition_percentage: Number(r.competition_percentage),
      profit_multiplier: Number(r.profit_multiplier),
      stock_quantity: r.stock_quantity,
      interval_minutes: r.interval_minutes,
      disable_when_unpriced: r.disable_when_unpriced,
      is_active: r.is_active,
      profit_ranges: JSON.stringify(r.profit_ranges || [], null, 2),
    });
  return (
    <div className="page wide">
      <div className="pageHead">
        <div>
          <small>قیمت گذاری خودکار</small>
          <h1>قیمت‌گذاری خودکار</h1>
          <p>
            نسخه Laravel منطق پلاگین شما: منابع خرید/فروش، رقابت، حداقل سود،
            بازه‌های سود، موجودی و زمان‌بندی مستقل هر دسته.
          </p>
        </div>
        <button
          type="button"
          className="secondary"
          onClick={async () => {
            try {
              const r = await autoPricingStatus();
              setMsg(
                r.ok
                  ? "سرویس قیمت‌گذاری در دسترس است."
                  : `سرویس پاسخ ${r.status} داد.`,
              );
            } catch (e) {
              setMsg(e instanceof Error ? e.message : "خطا");
            }
          }}
        >
          بررسی وضعیت سرویس
        </button>
      </div>
      {msg ? (
        <button
          type="button"
          className="inlineNotice"
          onClick={() => setMsg("")}
        >
          {msg}
        </button>
      ) : null}
      <section className="panel pricingGlobal">
        <h3>اتصال Dalga</h3>
        <label>
          API قیمت
          <input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />
        </label>
        <label>
          API وضعیت
          <input
            value={statusUrl}
            onChange={(e) => setStatusUrl(e.target.value)}
          />
        </label>
        <label>
          Bearer Token
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
        </label>
        <label>
          Batch Limit
          <input
            type="number"
            min={1}
            max={500}
            value={batch}
            onChange={(e) => setBatch(Number(e.target.value))}
          />
        </label>
        <button
          type="button"
          className="secondary"
          onClick={() => void saveGlobal()}
        >
          ذخیره اتصال
        </button>
      </section>
      <div className="pricingLayout">
        <form className="panel pricingRuleForm" onSubmit={saveRule}>
          <div className="sectionTitleRow">
            <div>
              <small>قانون قیمت گذاری</small>
              <h2>{form.id ? "ویرایش قانون" : "قانون جدید"}</h2>
            </div>
            {form.id ? (
              <button
                type="button"
                className="textButton"
                onClick={() => setForm(empty)}
              >
                لغو
              </button>
            ) : null}
          </div>
          <label>
            نام قانون
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <div className="twoFields">
            <label>
              دسته پروژه
              <select
                value={form.category_id}
                onChange={(e) =>
                  setForm({ ...form, category_id: e.target.value })
                }
              >
                <option value="">همه محصولات فعال</option>
                {opts.categories.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Category Key
              <input
                value={form.category_key}
                onChange={(e) =>
                  setForm({ ...form, category_key: e.target.value })
                }
                placeholder="mobile"
              />
            </label>
          </div>
          <label>
            منابع خرید
            <input
              value={form.buy_sources}
              onChange={(e) =>
                setForm({ ...form, buy_sources: e.target.value })
              }
              placeholder="digikala,technolife"
            />
          </label>
          <label>
            منابع فروش
            <input
              value={form.sell_sources}
              onChange={(e) =>
                setForm({ ...form, sell_sources: e.target.value })
              }
            />
          </label>
          <div className="twoFields">
            <label>
              درصد رقابت
              <input
                type="number"
                step="0.01"
                value={form.competition_percentage}
                onChange={(e) =>
                  setForm({
                    ...form,
                    competition_percentage: Number(e.target.value),
                  })
                }
              />
            </label>
            <label>
              ضریب سود ٪
              <input
                type="number"
                step="1"
                value={form.profit_multiplier}
                onChange={(e) =>
                  setForm({
                    ...form,
                    profit_multiplier: Number(e.target.value),
                  })
                }
              />
            </label>
          </div>
          <div className="twoFields">
            <label>
              موجودی پیش‌فرض
              <input
                type="number"
                min={0}
                value={form.stock_quantity}
                onChange={(e) =>
                  setForm({ ...form, stock_quantity: Number(e.target.value) })
                }
              />
            </label>
            <label>
              فاصله اجرا (دقیقه)
              <input
                type="number"
                min={5}
                value={form.interval_minutes}
                onChange={(e) =>
                  setForm({ ...form, interval_minutes: Number(e.target.value) })
                }
              />
            </label>
          </div>
          <label>
            بازه‌های سود JSON
            <textarea
              rows={7}
              value={form.profit_ranges}
              onChange={(e) =>
                setForm({ ...form, profit_ranges: e.target.value })
              }
            />
            <small>type می‌تواند fixed یا percent باشد.</small>
          </label>
          <div className="twoFields">
            <label className="checkLabel">
              <input
                type="checkbox"
                checked={form.disable_when_unpriced}
                onChange={(e) =>
                  setForm({ ...form, disable_when_unpriced: e.target.checked })
                }
              />{" "}
              بدون قیمت = ناموجود
            </label>
            <label className="checkLabel">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm({ ...form, is_active: e.target.checked })
                }
              />{" "}
              اجرای خودکار
            </label>
          </div>
          <button className="primary" type="submit">
            ذخیره قانون
          </button>
        </form>
        <section className="pricingRules">
          {rules.map((r) => (
            <article className="panel pricingRuleCard" key={r.id}>
              <div>
                <span
                  className={`statusBadge ${r.is_active ? "published" : "archived"}`}
                >
                  {r.is_active ? "فعال" : "خاموش"}
                </span>
                <h3>{r.name}</h3>
                <p>
                  {r.category?.name || "همه محصولات"} · {r.category_key}
                </p>
              </div>
              <div className="ruleStats">
                <span>
                  هر <b>{r.interval_minutes.toLocaleString("fa-IR")}</b> دقیقه
                </span>
                <span>
                  رقابت{" "}
                  <b>
                    {Number(r.competition_percentage).toLocaleString("fa-IR")}%
                  </b>
                </span>
                <span>
                  موجودی <b>{r.stock_quantity.toLocaleString("fa-IR")}</b>
                </span>
              </div>
              <small>
                آخرین اجرا:{" "}
                {r.last_run_at
                  ? new Date(r.last_run_at).toLocaleString("fa-IR")
                  : "هنوز اجرا نشده"}
              </small>
              <div className="rowActions">
                <button
                  type="button"
                  className="rowAction"
                  onClick={() => edit(r)}
                >
                  ویرایش
                </button>
                <button
                  type="button"
                  className="rowAction"
                  onClick={async () => {
                    const x = await runAutoPricingRule(r.id);
                    setMsg(
                      `${x.updated} به‌روزرسانی، ${x.failed} خطا، ${x.skipped} بدون تغییر`,
                    );
                    await load();
                  }}
                >
                  اجرای دستی
                </button>
                <button
                  type="button"
                  className="rowAction dangerAction"
                  onClick={async () => {
                    if (confirm("حذف قانون؟")) {
                      await deleteAutoPricingRule(r.id);
                      await load();
                    }
                  }}
                >
                  حذف
                </button>
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
