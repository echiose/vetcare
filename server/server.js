require("dotenv").config(); // read .env file

const app = require("./src/app"); // import the Express app
const { startReminderJob } = require("./src/jobs/reminderJob"); // import the function to start the reminder job

const PORT = process.env.PORT || 5000; 

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  startReminderJob(); // start the reminder job when the server starts
});