import {defineArrayMember, defineField, defineType} from 'sanity'
import {slugShape} from '../../lib/slugRules'

export const caseStudy = defineType({
  name: 'caseStudy',
  title: 'Case study',
  type: 'document',
  groups: [
    {name: 'content', title: 'Content', default: true},
    {name: 'seo', title: 'SEO'},
  ],
  fields: [
    defineField({
      name: 'client',
      title: 'Client name',
      type: 'string',
      group: 'content',
      validation: (rule) => rule.required().max(60),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      group: 'content',
      options: {source: 'client'},
      description: 'URL: /our-work/[slug]',
      validation: slugShape,
    }),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      group: 'content',
      options: {
        list: [
          {title: 'Live', value: 'live'},
          {title: 'Coming soon', value: 'comingSoon'},
        ],
        layout: 'radio',
      },
      initialValue: 'comingSoon',
      description: '"Coming soon" renders the non-clickable card state on Our Work',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'pageBuilt',
      title: 'Page is built',
      type: 'boolean',
      group: 'content',
      initialValue: false,
      description:
        'Off = the body still holds the copywriter brief: the page is kept out of the sitemap and marked noindex, so unfinished wording can never be picked up by Google. Turn on once the real copy has landed. Separate from Status, which only controls how the card looks on Our Work — a story can be worth listing before its write-up is finished.',
    }),
    // Case cards are tagged by service in Our Work/Services contexts and by
    // industry on Industries pages — both references required (spec D11).
    defineField({
      name: 'service',
      title: 'Service delivered',
      type: 'reference',
      group: 'content',
      to: [{type: 'service'}],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'industry',
      title: 'Industry',
      type: 'reference',
      group: 'content',
      to: [{type: 'industry'}],
    }),
    defineField({
      name: 'headline',
      title: 'Headline',
      type: 'string',
      group: 'content',
      description: 'e.g. "HubSpot and Xero, finally talking to each other."',
      validation: (rule) => rule.required().max(120),
    }),
    defineField({
      name: 'resultLine',
      title: 'One-line result (cards)',
      type: 'string',
      group: 'content',
      validation: (rule) => rule.max(160),
    }),
    defineField({
      name: 'stats',
      title: 'Key stats',
      type: 'array',
      group: 'content',
      of: [{type: 'stat'}],
      validation: (rule) => rule.max(3),
    }),
    defineField({
      name: 'photo',
      title: 'Project photo',
      type: 'imageWithAlt',
      group: 'content',
    }),
    defineField({
      name: 'videoUrl',
      title: 'Case study film (Vimeo URL)',
      type: 'url',
      group: 'content',
      description:
        'The full case study video — drives the "Watch the full case study" section and the video pane on service-page proof cards. Paste the Vimeo URL straight from the browser (unlisted links keep their privacy key).',
    }),
    defineField({
      name: 'videoStill',
      title: 'Film poster image',
      type: 'imageWithAlt',
      group: 'content',
      hidden: ({parent}) => !parent?.videoUrl,
      description:
        'Shown before the film is played, wherever it appears. Falls back to the Vimeo thumbnail if left empty.',
    }),
    defineField({
      name: 'videoTestimonial',
      title: 'Video testimonial',
      type: 'vimeoEmbed',
      group: 'content',
      description:
        'Optional. The section is left out entirely if this is empty, rather than showing an empty frame.',
    }),
    defineField({
      name: 'testimonial',
      title: 'Testimonial',
      type: 'reference',
      group: 'content',
      to: [{type: 'testimonial'}],
    }),
    defineField({
      // --- Case study v2 layout (designer, Aug 2026) ---
      // These fields were added after the group tabs above and missed
      // `group: 'content'` — with `groups` declared on the document, a
      // field with no group doesn't surface under any tab, so they were
      // silently invisible in the Studio form (not just uneditable —
      // there was no field there at all to find). Fixed 2026-09-11.
      name: 'clientLogo',
      title: 'Client logo (hero)',
      type: 'imageWithAlt',
      group: 'content',
    }),
    defineField({
      name: 'aboutImage',
      title: 'About-the-client image',
      type: 'imageWithAlt',
      group: 'content',
      description: "From the client's website, with permission",
    }),
    defineField({
      name: 'aboutBody',
      title: 'About the client',
      type: 'text',
      rows: 8,
      group: 'content',
      description: 'Plain paragraphs — blank line starts a new paragraph',
    }),
    defineField({
      name: 'challengeItems',
      title: 'The challenge',
      type: 'array',
      group: 'content',
      of: [
        defineArrayMember({
          name: 'storyItem',
          type: 'object',
          fields: [
            defineField({name: 'heading', title: 'Sub heading', type: 'string'}),
            defineField({name: 'text', title: 'Text', type: 'text', rows: 4}),
          ],
        }),
      ],
    }),
    defineField({
      name: 'solutionItems',
      title: 'The solution',
      type: 'array',
      group: 'content',
      of: [
        defineArrayMember({
          name: 'storyItem',
          type: 'object',
          fields: [
            defineField({name: 'heading', title: 'Sub heading', type: 'string'}),
            defineField({name: 'text', title: 'Text', type: 'text', rows: 6}),
          ],
        }),
      ],
    }),
    defineField({
      name: 'gallery',
      title: 'Gallery (three stills)',
      type: 'array',
      group: 'content',
      of: [defineArrayMember({type: 'imageWithAlt'})],
      validation: (rule) => rule.max(3),
      description: 'Zippily team working with the client — stills from the video if possible',
    }),
    defineField({
      name: 'resultsText',
      title: 'The results — intro',
      type: 'text',
      rows: 5,
      group: 'content',
    }),
    defineField({
      name: 'resultsBullets',
      title: 'The results — what working together brought',
      type: 'array',
      group: 'content',
      of: [defineArrayMember({type: 'string'})],
    }),
    defineField({
      name: 'fullBleedPhoto',
      title: 'Full-bleed photo (above the quote)',
      type: 'imageWithAlt',
      group: 'content',
    }),
    defineField({
      name: 'body',
      title: 'Story',
      type: 'blockContent',
      group: 'content',
      description: 'Full story for the detail page',
    }),
    // --- Case study v3 additions (Dec 2026, Accounting for Nature refresh) ---
    // All optional and hidden on the page when empty, so earlier case studies
    // render exactly as before. Plain-text fields accept [label](/path) links.
    defineField({
      name: 'shortVersion',
      title: 'The short version',
      type: 'text',
      rows: 4,
      group: 'content',
      description:
        'Shown first, under the hero. The 2 to 3 sentence answer AI search quotes. Links: [label](/path).',
      validation: (rule) => rule.max(600),
    }),
    defineField({
      name: 'snapshot',
      title: 'Snapshot panel',
      type: 'array',
      group: 'content',
      description:
        'Label and value pairs shown beside the short version (client, sector, location, HubSpot, connected to, services, result).',
      of: [
        defineArrayMember({
          name: 'snapshotRow',
          type: 'object',
          fields: [
            defineField({
              name: 'label',
              title: 'Label',
              type: 'string',
              validation: (rule) => rule.required().max(30),
            }),
            defineField({
              name: 'value',
              title: 'Value',
              type: 'string',
              validation: (rule) => rule.required().max(160),
            }),
          ],
          preview: {select: {title: 'label', subtitle: 'value'}},
        }),
      ],
      validation: (rule) => rule.max(10),
    }),
    defineField({
      name: 'clientUrl',
      title: 'Client website',
      type: 'url',
      group: 'content',
      description:
        'Adds a "Visit their website" link under About the client, and names the client in the page markup.',
      validation: (rule) => rule.uri({scheme: ['https']}),
    }),
    defineField({
      name: 'numberSolutionSteps',
      title: 'Number the solution steps',
      type: 'boolean',
      group: 'content',
      initialValue: false,
      description: 'On: the solution items are shown as numbered steps 1, 2, 3.',
    }),
    defineField({
      name: 'detailBody',
      title: 'More detail (table, tools used)',
      type: 'blockContent',
      group: 'content',
      description:
        'Shown after the solution and before the results. For a before/after table, "What we used", and similar.',
    }),
    defineField({
      name: 'quotes',
      title: 'Quotes ("In their words")',
      type: 'array',
      group: 'content',
      of: [defineArrayMember({type: 'text', rows: 3})],
      validation: (rule) => rule.max(3),
      description:
        'Up to three verbatim quotes, all attributed to the person on the Testimonial above. When filled, these replace the single testimonial quote on the page.',
    }),
    defineField({
      name: 'faqs',
      title: 'FAQs',
      type: 'array',
      group: 'content',
      of: [defineArrayMember({type: 'faqItem'})],
      validation: (rule) => rule.max(8),
      description:
        'Shown as an accordion near the end, and used for the FAQ search markup, so the two can never differ. Links: [label](/path).',
    }),
    defineField({
      name: 'closingCta',
      title: 'Closing call to action (override)',
      type: 'object',
      group: 'content',
      description: 'Leave empty to keep the standard "Want a story like this one?" closing section.',
      fields: [
        defineField({name: 'heading', title: 'Heading', type: 'string', validation: (rule) => rule.max(80)}),
        defineField({
          name: 'text',
          title: 'Text',
          type: 'text',
          rows: 3,
          description: 'Links: [label](/path).',
          validation: (rule) => rule.max(400),
        }),
        defineField({name: 'buttonLabel', title: 'Button label', type: 'string', validation: (rule) => rule.max(40)}),
        defineField({
          name: 'buttonUrl',
          title: 'Button link',
          type: 'url',
          validation: (rule) => rule.uri({scheme: ['https'], allowRelative: false}),
        }),
      ],
    }),
    defineField({name: 'seo', title: 'SEO', type: 'seo', group: 'seo'}),
  ],
  preview: {
    select: {title: 'client', subtitle: 'headline', media: 'photo'},
  },
})
