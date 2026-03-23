/**
 * DEVICEBOUND™ — Demo Agreements Data
 * Replace with Supabase/API in production
 */
const DEMO_AGREEMENTS = {
  'NDA-001': {
    id: 'NDA-001',
    type: 'NDA',
    title: 'Non-Disclosure Agreement',
    summary: 'By signing, you agree to keep confidential all proprietary information shared during the partnership. This includes business strategies, technical data, and any materials marked as confidential.',
    date: '2025-03-20',
  },
  'EVENT-002': {
    id: 'EVENT-002',
    type: 'EVENT',
    title: 'Conference Access Pass',
    summary: 'You acknowledge the terms of entry: valid ID required, no recording without permission, and adherence to venue conduct guidelines. This pass grants access to the main hall and workshops.',
    date: '2025-03-22',
  },
  'CONSENT-003': {
    id: 'CONSENT-003',
    type: 'CONSENT',
    title: 'Data Processing Consent',
    summary: 'You consent to the collection and processing of your personal data for the purposes of account management, communications, and service improvement. Data will be handled per our Privacy Policy.',
    date: '2025-03-21',
  },
};

function getAgreement(id) {
  const key = String(id).toUpperCase().trim();
  return DEMO_AGREEMENTS[key] || null;
}

function getAllAgreementIds() {
  return Object.keys(DEMO_AGREEMENTS);
}
