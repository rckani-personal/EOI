import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../src/generated/prisma/client';

const url = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : undefined;
const prisma = new PrismaClient({ adapter: new PrismaMariaDb({
  host: process.env.DB_HOST || url?.hostname || '127.0.0.1',
  port: Number(process.env.DB_PORT || url?.port || 3306),
  user: process.env.DB_USER || decodeURIComponent(url?.username || 'root'),
  password: process.env.DB_PASSWORD || decodeURIComponent(url?.password || 'root'),
  database: process.env.DB_NAME || decodeURIComponent(url?.pathname.slice(1) || 'expressions_india'),
  connectionLimit: 5,
}) });
const categories = [
  'Indian Classical Music','Folk Music','Classical Dance','Folk Dance','Performing Arts','Theatre',
  'Indian Cinema and Cultural Storytelling','Literature and Poetry','Indian Languages','Painting and Visual Arts',
  'Sculpture','Architecture','Temple Heritage','Ancient Civilizations','Festivals','Rituals','Traditions and Customs',
  'Indigenous and Tribal Cultures','Philosophical Traditions','Museums','Cultural Preservation','UNESCO Heritage',
  'Handloom and Textiles','Traditional Crafts','Regional Food Heritage','Contemporary Indian Art','Cultural Institutions'
];
const regions = ['North India','South India','East India','West India','Central India','North East India','Tamil Nadu','Assam','Gujarat','Karnataka','Kerala','Rajasthan','Odisha','Maharashtra','Bengal','Kashmir'];
const languages = [['English','en'],['Hindi','hi'],['Tamil','ta'],['Bengali','bn'],['Assamese','as'],['Kannada','kn'],['Malayalam','ml'],['Telugu','te'],['Marathi','mr'],['Gujarati','gu'],['Odia','or'],['Punjabi','pa'],['Urdu','ur'],['Sanskrit','sa']];
const topics = ['Yakshagana','Bharatanatyam','Carnatic music','Indian textiles','Temple architecture','Tribal traditions','Stepwells','Raga'];

async function main() {
  for (const [sortOrder, name] of categories.entries()) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    await prisma.category.upsert({ where: { slug }, update: { name, sortOrder }, create: { name, slug, sortOrder } });
  }
  for (const name of regions) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    await prisma.region.upsert({ where: { slug }, update: { name }, create: { name, slug } });
  }
  for (const [name, code] of languages) await prisma.language.upsert({ where: { code }, update: { name }, create: { name, code } });
  for (const name of topics) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    await prisma.topic.upsert({ where: { slug }, update: { name }, create: { name, slug, kind: 'tradition' } });
  }
  console.log(`Seeded ${categories.length} categories, ${regions.length} regions, ${languages.length} languages, ${topics.length} topics.`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
