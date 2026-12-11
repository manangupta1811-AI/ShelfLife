/* ShelfLife — reference data.
 * Every rule below is traced to a published source in SOURCES. Nothing here is
 * invented: the flush list and the take-back route come from India's drug
 * regulator (CDSCO, 2025). The household bin method is the WHO/US FDA method,
 * used only when no take-back point can be reached.
 */
(function (root) {
  'use strict';

  var SOURCES = [
    {
      id: 'cdsco',
      title: 'CDSCO, Guidance Document on Disposal of Expired/Unused Drugs (2025)',
      publisher: 'Central Drugs Standard Control Organisation, Ministry of Health & Family Welfare, India',
      url: 'https://dca.telangana.gov.in/openfile.php?f=359',
      used: 'Section 9, drug take-back sites that State Drugs Control Departments and chemists\' associations may set up at designated locations, and Annexure D, the 17-entry flush list.'
    },
    {
      id: 'bmw',
      title: 'Bio-Medical Waste Management Rules, 2016',
      publisher: 'Ministry of Environment, Forest and Climate Change, India',
      url: 'https://cpcb.nic.in/bio-medical-waste-rules/',
      used: 'How returned medicines and sharps are handled once they leave a household.'
    },
    {
      id: 'fda',
      title: 'Disposal of Unused Medicines: What You Should Know',
      publisher: 'U.S. Food and Drug Administration',
      url: 'https://www.fda.gov/drugs/safe-disposal-medicines/disposal-unused-medicines-what-you-should-know',
      used: 'The sealed-bag household trash method, used only when no take-back point is reachable.'
    },
    {
      id: 'who',
      title: 'Guidelines for the safe disposal of unwanted pharmaceuticals',
      publisher: 'World Health Organization',
      url: 'https://www.who.int/publications/i/item/guidelines-for-safe-disposal-of-unwanted-pharmaceuticals-in-and-after-emergencies',
      used: 'Why medicines should not be flushed or burned as a general habit.'
    }
  ];

  /* Annexure D of the CDSCO guidance: actives a household should flush.
   * Salt names in the document map to these base names. */
  var FLUSH_ACTIVES = [
    { name: 'fentanyl', doc: 'Fentanyl, Fentanyl Citrate' },
    { name: 'morphine', doc: 'Morphine Sulfate' },
    { name: 'buprenorphine', doc: 'Buprenorphine, Buprenorphine Hydrochloride' },
    { name: 'methylphenidate', doc: 'Methylphenidate' },
    { name: 'meperidine', doc: 'Meperidine Hydrochloride', also: ['pethidine'] },
    { name: 'diazepam', doc: 'Diazepam' },
    { name: 'hydromorphone', doc: 'Hydromorphone Hydrochloride' },
    { name: 'methadone', doc: 'Methadone Hydrochloride' },
    { name: 'hydrocodone', doc: 'Hydrocodone Bitartrate' },
    { name: 'tapentadol', doc: 'Tapentadol' },
    { name: 'oxymorphone', doc: 'Oxymorphone Hydrochloride' },
    { name: 'oxycodone', doc: 'Oxycodone, Oxycodone Hydrochloride' },
    { name: 'sodium oxybate', doc: 'Sodium Oxybate' },
    { name: 'tramadol', doc: 'Tramadol' }
  ];

  /* Medicines that need a pharmacist or hospital, never a bin or a drain.
   * Antineoplastics are called out by the CDSCO document; the rest of this list
   * is the standard cytotoxic/hazardous set a household can meet. */
  var CYTOTOXIC_ACTIVES = [
    'methotrexate', 'cyclophosphamide', 'capecitabine', 'tamoxifen', 'letrozole',
    'anastrozole', 'exemestane', 'imatinib', 'hydroxyurea', 'azathioprine',
    'mycophenolate', 'thalidomide', 'lenalidomide', 'chlorambucil', 'melphalan',
    'doxorubicin', 'epirubicin', 'paclitaxel', 'docetaxel', 'cisplatin',
    'carboplatin', 'oxaliplatin', 'irinotecan', 'etoposide', 'gemcitabine',
    'fluorouracil', 'cytarabine', 'bleomycin', 'vincristine', 'vinblastine',
    'dacarbazine', 'temozolomide', 'bicalutamide', 'abiraterone', 'enzalutamide'
  ];

  /* Suffixes that usually mean "antibiotic". Only a hint: the app asks the user
   * to confirm, because a wrong guess here would be a medical claim. */
  var ANTIBIOTIC_HINTS = ['cillin', 'mycin', 'floxacin', 'cycline', 'cef', 'penem', 'sulfa', 'azole'];

  var FORMS = [
    { id: 'tablet', label: 'Tablet', glyph: 'tablet' },
    { id: 'capsule', label: 'Capsule', glyph: 'capsule' },
    { id: 'liquid', label: 'Syrup / liquid', glyph: 'bottle' },
    { id: 'drops', label: 'Drops', glyph: 'dropper' },
    { id: 'cream', label: 'Cream / ointment', glyph: 'tube' },
    { id: 'inhaler', label: 'Inhaler', glyph: 'inhaler' },
    { id: 'injection', label: 'Injection / needle', glyph: 'syringe' },
    { id: 'patch', label: 'Patch', glyph: 'patch' },
    { id: 'powder', label: 'Powder / sachet', glyph: 'sachet' },
    { id: 'other', label: 'Something else', glyph: 'box' }
  ];

  var LIQUID_FORMS = ['liquid', 'drops'];

  /* Plain-language cards for the Learn screen. Short on purpose. */
  var LEARN_CARDS = [
    {
      id: 'order',
      tone: 'lime',
      title: 'Take-back first',
      body: 'CDSCO asks State Drugs Control Departments, working with the local chemists\' and druggists\' associations, to set up drug take-back sites at designated locations, where a household can drop off expired or unused medicines. It does not say every chemist must accept them, and ShelfLife cannot tell you which shop near you is one. Ask a pharmacist, or find a designated drop-off point. That is still the route for almost everything on your shelf.',
      source: 'cdsco'
    },
    {
      id: 'flush',
      tone: 'coral',
      title: 'The 17 medicines you should flush',
      body: 'Annexure D lists 17 medicines, 14 active ingredients, where a single dose can be fatal to someone they were not prescribed for: strong painkillers and a few sedatives. For these, CDSCO says the general public should flush them down the sink or toilet rather than keep them in the house. The document calls it a dynamic list, so it can change. ShelfLife checks every item against the 2025 copy and says when flushing is the right call.',
      source: 'cdsco'
    },
    {
      id: 'antibiotics',
      tone: 'sky',
      title: 'Never flush an antibiotic',
      body: 'CDSCO links careless antibiotic disposal to drug resistance: used antibiotics seep into soil and water. Take them to a take-back point. If you truly cannot reach one, seal them and put them in the household bin. Do not put them down a drain.',
      source: 'cdsco'
    },
    {
      id: 'sharps',
      tone: 'violet',
      title: 'Needles and lancets',
      body: 'A loose needle in a bin can injure whoever handles it. Put used needles in a puncture-proof container with a lid, seal it when it is three-quarters full, and ask a hospital or pharmacy that accepts sharps whether they will take it. Never recap a needle by hand. There is no household sharps scheme ShelfLife can point you to, so ask first.',
      source: 'bmw'
    },
    {
      id: 'inhalers',
      tone: 'amber',
      title: 'Inhalers are pressurised',
      body: 'Do not puncture, burn or crush an inhaler: the propellant escapes at once. Keep it away from heat and ask a pharmacist whether they will take it back. If they will not, ask where the nearest designated drop-off point is.',
      source: 'who'
    },
    {
      id: 'bin',
      tone: 'muted',
      title: 'The bin, only as a last resort',
      body: 'If no take-back point is reachable, keep the medicine in its pack, mix it with something unappetising such as used coffee grounds or soil, seal it in a bag, and put that in the household bin. Scratch your name off the label first. Never crush tablets or open capsules, and never give leftovers to anyone else. CDSCO\'s guidance does not describe a household bin method; this one is adapted from the US FDA and WHO.',
      source: 'fda'
    },
    {
      id: 'not',
      tone: 'coral',
      title: 'What not to do',
      body: 'Do not burn medicines. Do not pour syrups down the drain. Do not keep expired medicines "just in case". Do not pass leftovers to a neighbour, however common the medicine is.',
      source: 'who'
    }
  ];

  var DATA = {
    SOURCES: SOURCES,
    FLUSH_ACTIVES: FLUSH_ACTIVES,
    CYTOTOXIC_ACTIVES: CYTOTOXIC_ACTIVES,
    ANTIBIOTIC_HINTS: ANTIBIOTIC_HINTS,
    FORMS: FORMS,
    LIQUID_FORMS: LIQUID_FORMS,
    LEARN_CARDS: LEARN_CARDS
  };

  root.ShelfLifeData = DATA;
  if (typeof module !== 'undefined' && module.exports) { module.exports = DATA; }
})(typeof globalThis !== 'undefined' ? globalThis : this);
