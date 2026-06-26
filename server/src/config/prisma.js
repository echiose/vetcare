//const { PrismaClient } = require("@prisma/client"); 

//const prisma = new PrismaClient(); // create a new instance of PrismaClient to interact with the database

//module.exports = prisma; 

require('dotenv').config();

const { PrismaClient } = require('@prisma/client'); // import PrismaClient from the Prisma library
const { PrismaPg } = require('@prisma/adapter-pg');

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

module.exports = prisma;// export the Prisma client instance to be used in other parts of the application (e.g., in services and controllers)