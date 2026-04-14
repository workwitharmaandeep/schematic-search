import 'dotenv/config'; 
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

const dbUrl = new URL(process.env.DATABASE_URL);
const adapter = new PrismaMariaDb({
  host: dbUrl.hostname,
  port: Number(dbUrl.port) || 3306,
  user: dbUrl.username,
  password: decodeURIComponent(dbUrl.password),
  database: dbUrl.pathname.substring(1),
  ssl: true 
});

const prisma = new PrismaClient({ adapter });
const TARGET_URL = 'http://www.schematicsforfree.com/files/All_Files_by_Directory%202025-08-06.txt'; 

// Helper function to safely encode URLs
function buildValidUrl(folderPath, filename) {
  let encodedCategory = '';
  
  if (folderPath && folderPath !== 'Uncategorized') {
    encodedCategory = folderPath
      .split(/[/\\]+/) // Split by both Windows (\) and Linux (/) slashes
      .filter(Boolean) // Remove any empty spaces
      .map(folder => encodeURIComponent(folder))
      .join('/') + '/'; // Stitch back together with proper web slashes
  }

  const encodedFile = encodeURIComponent(filename);

  return `http://www.schematicsforfree.com/files/${encodedCategory}${encodedFile}`;
}

async function syncDatabase() {
  console.log('Fetching master index...');
  
  try {
    const response = await fetch(TARGET_URL);
    if (!response.ok) throw new Error(`Failed to fetch: ${response.statusText}`);
    
    const text = await response.text();
    const lines = text.split('\n');
    
    const records = [];
    let currentCategory = 'Uncategorized';

    for (const line of lines) {
      const cleanLine = line.trim();
      if (!cleanLine) continue;

      // Legacy check in case some files DO use folder headers
      if (cleanLine.endsWith(':')) {
        currentCategory = cleanLine.replace(':', '');
        continue;
      }

      // 🚨 THE FIX IS HERE 🚨
      if (cleanLine.match(/\.(pdf|zip|gif|jpg|png|txt)$/i)) {
        
        let fileName = cleanLine;
        let fileCategory = currentCategory;

        // If the line contains a slash, it's a full path, not just a file name!
        if (cleanLine.includes('/') || cleanLine.includes('\\')) {
          const parts = cleanLine.split(/[/\\]+/);
          fileName = parts.pop(); // The very last item is the actual file
          fileCategory = parts.join('/'); // Everything before it is the category path
          
          // Clean up leading dots (e.g., changes "./Audio" to "Audio")
          fileCategory = fileCategory.replace(/^\.[\/\\]?/, '');
        }

        records.push({
          title: fileName,
          category: fileCategory || 'Uncategorized',
          url: buildValidUrl(fileCategory, fileName) 
        });
      }
    }

    console.log(`Found ${records.length} items.`);
    
    console.log('Clearing old database records...');
    await prisma.schematic.deleteMany({});

    console.log('Inserting new records...');
    for (let i = 0; i < records.length; i += 1000) {
      const chunk = records.slice(i, i + 1000);
      await prisma.schematic.createMany({
        data: chunk,
        skipDuplicates: true, 
      });
      console.log(`Inserted ${Math.min(i + 1000, records.length)} / ${records.length} records...`);
    }
    
    console.log('✅ Sync complete!');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

syncDatabase();