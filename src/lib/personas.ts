import personasJson from '@/data/personas.json';
import { PersonasSchema } from '@/data/schema';

export const PERSONAS = PersonasSchema.parse(personasJson);
