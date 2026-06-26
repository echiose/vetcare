-- DropForeignKey
ALTER TABLE "Appointment" DROP CONSTRAINT "Appointment_roomId_fkey";

-- AlterTable
ALTER TABLE "Appointment" ALTER COLUMN "roomId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE SET NULL ON UPDATE CASCADE;
