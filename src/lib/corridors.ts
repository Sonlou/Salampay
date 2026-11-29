export interface CorridorMarket {
  id: string;
  country: string;
  currency: string;
  flag: string;
  mobileMoneyRails: string[];
  remittanceOperators: string[];
  regulatoryNote: string;
  estimatedLegacyFee: string;
  solanaSettlementFee: string;
  isDemoPayout: boolean;
}

export const TARGET_CORRIDORS: CorridorMarket[] = [
  {
    id: 'ethiopia',
    country: 'Ethiopia',
    currency: 'ETB',
    flag: '🇪🇹',
    mobileMoneyRails: ['Telebirr', 'CBE Birr'],
    remittanceOperators: ['Western Union', 'MoneyGram', 'Dahabshiil', 'LemFi', 'WorldRemit'],
    regulatoryNote:
      'National Bank of Ethiopia (NBE) prohibits unauthorized retail crypto/stablecoin settlement. ETB is sole legal tender. Local payout shown is a demonstration.',
    estimatedLegacyFee: '4.5% – 7.5% (fee + FX markup)',
    solanaSettlementFee: '< $0.001 (Devnet USDC)',
    isDemoPayout: true,
  },
  {
    id: 'somalia',
    country: 'Somalia',
    currency: 'SOS / USD',
    flag: '🇸🇴',
    mobileMoneyRails: ['Hormuud (EVC Plus)', 'Somtel (eDahab)'],
    remittanceOperators: ['Dahabshiil', 'Juba Express', 'WorldRemit'],
    regulatoryNote:
      'Central Bank of Somalia (CBS) has not licensed VASPs; cryptocurrencies are not legal tender. Mobile money integration shown is a demonstration.',
    estimatedLegacyFee: '$3 – $10 + FX spread',
    solanaSettlementFee: '< $0.001 (Devnet USDC)',
    isDemoPayout: true,
  },
  {
    id: 'djibouti',
    country: 'Djibouti',
    currency: 'DJF',
    flag: '🇩🇯',
    mobileMoneyRails: ['Djibouti Telecom Mobile Wallet'],
    remittanceOperators: ['Dahabshiil', 'Western Union'],
    regulatoryNote:
      'Banque Centrale de Djibouti (BCD) has no specific VASP licensing framework; governed by general banking AML rules. Local payout is a demonstration.',
    estimatedLegacyFee: '5.0% – 8.0%',
    solanaSettlementFee: '< $0.001 (Devnet USDC)',
    isDemoPayout: true,
  },
  {
    id: 'eritrea',
    country: 'Eritrea',
    currency: 'ERN',
    flag: '🇪🇷',
    mobileMoneyRails: ['Limited / Cash & Bank Pickup'],
    remittanceOperators: ['Dahabshiil', 'Western Union'],
    regulatoryNote:
      'Strict state FX controls; no formal VASP framework. Local payout integration is a conceptual demonstration only.',
    estimatedLegacyFee: '6.0% – 10.0%',
    solanaSettlementFee: '< $0.001 (Devnet USDC)',
    isDemoPayout: true,
  },
  {
    id: 'south-sudan',
    country: 'South Sudan',
    currency: 'SSP',
    flag: '🇸🇸',
    mobileMoneyRails: ['MTN Mobile Money', 'Digitel', 'M-Gurush'],
    remittanceOperators: ['Dahabshiil', 'Western Union'],
    regulatoryNote:
      'Bank of South Sudan has no formal digital asset framework. Local payout integration shown is a demonstration.',
    estimatedLegacyFee: '5.5% – 9.0%',
    solanaSettlementFee: '< $0.001 (Devnet USDC)',
    isDemoPayout: true,
  },
];

export interface PayoutPartner {
  id: string;
  name: string;
  type: 'Mobile Money' | 'Regional MSO' | 'Global MSO';
  countries: string[];
  apiStatus: 'Demonstration Only (No Public Blockchain API)';
  description: string;
}

export const PAYOUT_PARTNERS: PayoutPartner[] = [
  {
    id: 'telebirr',
    name: 'Telebirr (Ethio Telecom)',
    type: 'Mobile Money',
    countries: ['Ethiopia'],
    apiStatus: 'Demonstration Only (No Public Blockchain API)',
    description:
      'Dominant Ethiopian mobile wallet receiving international remittances via licensed MSO partners.',
  },
  {
    id: 'evc-plus',
    name: 'Hormuud EVC Plus',
    type: 'Mobile Money',
    countries: ['Somalia'],
    apiStatus: 'Demonstration Only (No Public Blockchain API)',
    description:
      'Leading Somali mobile money network used daily for merchant and P2P USD/SOS transfers.',
  },
  {
    id: 'dahabshiil',
    name: 'Dahabshiil',
    type: 'Regional MSO',
    countries: ['Ethiopia', 'Somalia', 'Djibouti', 'Eritrea', 'South Sudan'],
    apiStatus: 'Demonstration Only (No Public Blockchain API)',
    description:
      'Largest Horn of Africa money transfer operator with cash pickup, bank, and mobile wallet payout.',
  },
  {
    id: 'western-union',
    name: 'Western Union / MoneyGram',
    type: 'Global MSO',
    countries: ['Ethiopia', 'Somalia', 'Djibouti', 'Eritrea', 'South Sudan'],
    apiStatus: 'Demonstration Only (No Public Blockchain API)',
    description:
      'Global cash-pickup and bank-deposit networks partnering with local commercial banks.',
  },
];
