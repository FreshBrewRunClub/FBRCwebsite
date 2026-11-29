import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    description: z.string().optional(),
    cover: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

const lists = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/lists' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    order: z.number().default(100),
    updated: z.coerce.date().optional(),
    items: z.array(z.object({
      name: z.string(),
      link: z.string(),
      store: z.string().optional(),
      price: z.string().optional(),
      image: z.string().optional(),
      note: z.string().optional(),
    })).default([]),
  }),
});

export const collections = { posts, lists };
