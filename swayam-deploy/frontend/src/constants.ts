export const BACTERIA_DATA = {
  'Escherichia coli': {
    shape: 'Rod',
    gramType: 'Gram Negative',
    tag: 'Pathogenic/Non-Pathogenic',
    description: 'Escherichia coli (E. coli) is a Gram-negative, rod-shaped bacterium that is commonly found in the lower intestine of warm-blooded organisms.',
    riskLevel: 'Medium'
  },
  'Staphylococcus aureus': {
    shape: 'Cocci',
    gramType: 'Gram Positive',
    tag: 'Pathogenic',
    description: 'Staphylococcus aureus is a Gram-positive, round-shaped bacterium that is a member of the Bacillota, and is a usual member of the microbiota of the body.',
    riskLevel: 'High'
  }
} as const;
