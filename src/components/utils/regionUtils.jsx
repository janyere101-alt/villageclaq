export const REGION_PAYMENT_PROFILES = {
  US: {
    recommendedContributionMethods: ["zelle", "cash_app", "bank_transfer", "cash", "stripe_card"],
    recommendedSubscriptionMethods: ["stripe_card", "zelle", "bank_transfer"],
  },
  CA: {
    recommendedContributionMethods: ["stripe_card", "bank_transfer", "cash"],
    recommendedSubscriptionMethods: ["stripe_card", "bank_transfer"],
  },
  CM: { // Cameroon
    recommendedContributionMethods: ["mobile_money_manual", "cash", "bank_transfer"],
    recommendedSubscriptionMethods: ["mobile_money_manual", "bank_transfer", "cash"],
  },
  GB: {
    recommendedContributionMethods: ["stripe_card", "bank_transfer", "cash"],
    recommendedSubscriptionMethods: ["stripe_card", "bank_transfer"],
  },
  FR: {
    recommendedContributionMethods: ["stripe_card", "bank_transfer", "cash"],
    recommendedSubscriptionMethods: ["stripe_card", "bank_transfer"],
  },
  NG: {
    recommendedContributionMethods: ["mobile_money_manual", "bank_transfer", "cash"],
    recommendedSubscriptionMethods: ["bank_transfer", "cash"],
  },
  DEFAULT: {
    recommendedContributionMethods: ["stripe_card", "bank_transfer", "cash"],
    recommendedSubscriptionMethods: ["stripe_card", "bank_transfer"],
  },
};

const mapCountryToCode = (countryName) => {
    if (!countryName) return 'US';
    const c = countryName.trim().toUpperCase();
    
    if (['US', 'USA', 'UNITED STATES', 'AMERICA'].includes(c)) return 'US';
    if (['CM', 'CAMEROON'].includes(c)) return 'CM';
    if (['NG', 'NIGERIA'].includes(c)) return 'NG';
    if (['CA', 'CANADA'].includes(c)) return 'CA';
    if (['GB', 'UK', 'UNITED KINGDOM', 'ENGLAND'].includes(c)) return 'GB';
    if (['FR', 'FRANCE'].includes(c)) return 'FR';
    if (['GH', 'GHANA'].includes(c)) return 'GH';
    if (['KE', 'KENYA'].includes(c)) return 'KE';
    if (['ZA', 'SOUTH AFRICA'].includes(c)) return 'ZA';
    
    // Basic heuristics for continent if exact match fails
    if (c.length === 2) return c; // Assume it's an ISO code
    
    return 'US'; // Default fallback
};

export const getUserRegionCode = (user, group) => {
    // Priority: User Country -> Group Country -> 'US'
    if (user?.country) return mapCountryToCode(user.country);
    if (group?.country) return mapCountryToCode(group.country);
    return 'US';
};

export const getPaymentMethodsForRegion = (regionCode, context = 'contribution') => {
    const profile = REGION_PAYMENT_PROFILES[regionCode] || REGION_PAYMENT_PROFILES.DEFAULT;
    return context === 'subscription' 
        ? profile.recommendedSubscriptionMethods 
        : profile.recommendedContributionMethods;
};

export const getBillingInstructionsForRegion = (regionCode) => {
    // Groups: US, Africa (CM, NG, GH, KE, ZA), EU/Asia/Other
    
    if (['US'].includes(regionCode)) {
        return {
            methodsText: "Zelle, bank transfer or cash",
            offlineHelper: "Zelle, bank transfer, cash",
            details: [
                "<strong>Zelle:</strong> payments@villageclaq.com",
                "<strong>Cash App:</strong> $VillageClaqHQ",
                "<strong>Note:</strong> Include Group Name"
            ]
        };
    }
    
    if (['CM', 'NG', 'GH', 'KE', 'ZA'].includes(regionCode)) {
        return {
            methodsText: "Mobile Money, bank transfer or cash",
            offlineHelper: "Mobile Money, bank transfer, cash",
            details: [
                "<strong>MTN MoMo:</strong> +237 677 77 62 14 (VillageClaq HQ)",
                "<strong>Orange Money:</strong> +237 699 99 99 99",
                "<strong>Reference:</strong> Your Group Name"
            ]
        };
    }
    
    // Default (EU/CA/Asia)
    return {
        methodsText: "bank transfer or cash",
        offlineHelper: "Bank transfer, cash",
        details: [
            "<strong>Bank:</strong> Global Citizens Bank",
            "<strong>Account:</strong> 8822-1100-2233",
            "<strong>SWIFT:</strong> GCBUS33",
            "<strong>Reference:</strong> Your Group Name"
        ]
    };
};