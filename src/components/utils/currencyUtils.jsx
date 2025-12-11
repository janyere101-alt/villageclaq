export const COUNTRY_TO_CURRENCY = {
  CM: "XAF", // Cameroon
  CA: "CAD", // Canada
  US: "USD", // United States
  NG: "NGN", // Nigeria
  FR: "EUR",
  DE: "EUR",
  ES: "EUR",
  IT: "EUR",
  PT: "EUR",
  NL: "EUR",
  BE: "EUR",
  IE: "EUR",
  AT: "EUR",
  FI: "EUR",
  // Add more as needed
  GB: "GBP",
  GH: "NGN", // Or GHS if we support it, defaulting to NGN for now based on prompt list or just USD default
  KE: "USD", // Defaulting to USD for now
};

export const DEFAULT_CURRENCY = "USD";

export const CURRENCY_LABELS = {
    XAF: "XAF (CFA Franc)",
    USD: "USD (US Dollar)",
    CAD: "CAD (Canadian Dollar)",
    NGN: "NGN (Nigerian Naira)",
    EUR: "EUR (Euro)",
    GBP: "GBP (British Pound)",
};

export function getDefaultCurrencyForCountry(countryCode) {
  return COUNTRY_TO_CURRENCY[countryCode] || DEFAULT_CURRENCY;
}

export function formatCurrency(amount, currencyCode = "USD") {
    const code = currencyCode.toUpperCase();
    let decimals = 2;
    if (code === 'XAF' || code === 'XOF') decimals = 0;
    
    try {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: code,
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
        }).format(amount);
    } catch (e) {
        return `${amount} ${code}`;
    }
}