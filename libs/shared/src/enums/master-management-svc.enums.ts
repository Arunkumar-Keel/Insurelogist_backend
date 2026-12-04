export enum DocumentType {
  brochure = 'brochure',
  policy_wording = 'policy_wording',
  prospectus = 'prospectus',
  claim_form = 'claim_form',
  proposal_form = 'proposal_form',
  other = 'other',
}

export enum ContactType {
  email = 'email',
  phone = 'phone',
  mobile = 'mobile',
  fax = 'fax',
  whatsapp = 'whatsapp',
  website = 'website',
  other = 'other',
}

export enum QuestionCategory {
  MEDICAL = 'MEDICAL',
  HABIT = 'HABIT',
  LIFESTYLE = 'LIFESTYLE',
  FAMILY_HISTORY = 'FAMILY_HISTORY',
  OCCUPATION = 'OCCUPATION',
}

export enum QuestionScope {
  INSURED = 'INSURED',
  PROPOSAL = 'PROPOSAL',
}

export enum QuestionType {
  SINGLE_CHOICE = 'SINGLE_CHOICE',
  MULTI_CHOICE = 'MULTI_CHOICE',
  BOOLEAN = 'BOOLEAN',
  TEXT = 'TEXT',
  NUMBER = 'NUMBER',
  DATE = 'DATE',
  GROUP = 'GROUP',
}

export enum DataType {
  STRING = 'STRING',
  NUMBER = 'NUMBER',
  BOOLEAN = 'BOOLEAN',
  DATE = 'DATE',
  JSON = 'JSON',
}
