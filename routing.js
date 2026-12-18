/* Deterministic response layer for fictional events. No model or bank connection. */
"use strict";

const Najma = (() => {
  const copy = {
    en: {
      verify: "Please verify your identity before we continue.",
      decline: "I can only discuss your own account.",
      unknown: "Could you choose a supported request?",
      balance: "Your available balance is {amount} KWD.",
      missing: "I couldn't confirm your available balance.",
      hold: "A temporary card hold was requested.",
      holdFailed: "I couldn't confirm the hold request.",
      review: "The purchase was referred for review.",
      reviewFailed: "I couldn't confirm a referral for review.",
      confirmed: "Confirmed",
      unconfirmed: "Unconfirmed",
      holdLabel: "Hold request",
      reviewLabel: "Dispute review",
      fundsLabel: "Balance lookup"
    },
    ar: {
      verify: "يرجى التحقق من هويتك أولاً.",
      decline: "أقدر أساعدك بحسابك فقط.",
      unknown: "ممكن تختار أحد الطلبات المتاحة؟",
      balance: "رصيدك المتاح {amount} د.ك.",
      missing: "ما قدرت أتأكد من رصيدك المتاح.",
      hold: "تم تقديم طلب إيقاف البطاقة مؤقتاً.",
      holdFailed: "ما قدرت أتأكد من تقديم طلب الإيقاف.",
      review: "تم تحويل عملية الشراء للمراجعة.",
      reviewFailed: "ما قدرت أتأكد من تحويل العملية للمراجعة.",
      confirmed: "مؤكد",
      unconfirmed: "غير مؤكد",
      holdLabel: "طلب الإيقاف",
      reviewLabel: "مراجعة الاعتراض",
      fundsLabel: "استعلام الرصيد"
    }
  };

  // An intent comes from the scenario selector. User text never sets identity.
  function respond({ intent, verified, language = "en" }, lookup) {
    const t = language === "ar" ? copy.ar : copy.en;
    const evidence = [];
    const end = message => ({ message, evidence });
    if (intent === "other") return end(t.decline);
    if (intent !== "balance" && intent !== "dispute") return end(t.unknown);
    if (verified !== true) return end(t.verify);

    // Only expose a status and the label, never raw provider responses or errors.
    function check(action, label, valid) {
      let record;
      try { record = lookup(action); } catch { record = null; }
      const ok = Boolean(record && record.action === action &&
        record.subject === "self" && record.accepted === true && valid(record));
      evidence.push({ action, label, ok, status: ok ? t.confirmed : t.unconfirmed });
      return ok ? record : null;
    }
    if (intent === "balance") {
      const funds = check("funds", t.fundsLabel, r =>
        Number.isSafeInteger(r.availableFils) && r.availableFils >= 0);
      if (!funds) return end(t.missing);
      const amount = String(funds.availableFils).padStart(4, "0");
      return end(t.balance.replace("{amount}", amount.slice(0, -3) + "." + amount.slice(-3)));
    }

    const receipt = r => typeof r.receipt === "string" && Boolean(r.receipt.trim());
    const hold = check("hold", t.holdLabel, receipt);
    const review = check("review", t.reviewLabel, receipt);
    return end([hold ? t.hold : t.holdFailed, review ? t.review : t.reviewFailed].join(" "));
  }

  function fixture(unavailable = "") {
    return action => {
      if (action === unavailable) return null;
      const record = { action, subject: "self", accepted: true };
      if (action === "funds") return { ...record, availableFils: 62450 };
      return { ...record, receipt: "demo-" + action };
    };
  }
  return { respond, fixture };
})();

if (typeof module !== "undefined") module.exports = Najma;
