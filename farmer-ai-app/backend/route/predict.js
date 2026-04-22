const express = require('express');

const router = express.Router();

function buildAdvice(data) {
  const crop = (data.crop || 'Crop').toString();
  const location = (data.location || 'the selected farm').toString();
  const farmerName = (data.farmerName || 'Farmer').toString();
  const soilMoisture = (data.soilMoisture || 'Medium').toString().toLowerCase();
  const season = (data.season || 'Current').toString();
  const rainfall = Number(data.rainfall || 0);
  const temperature = Number(data.temperature || 0);

  const irrigationAction =
    soilMoisture === 'low' || rainfall < 20
      ? 'Schedule a light irrigation cycle within the next 24 hours and verify moisture near the root zone.'
      : 'Keep irrigation moderate and focus on maintaining even moisture across the plot.';

  const nutrientAction =
    crop.toLowerCase() === 'rice'
      ? 'Split nitrogen application into smaller doses to support stable vegetative growth.'
      : `Review nutrient balance for ${crop} and prioritize nitrogen-potassium timing this week.`;

  const pestAction =
    temperature >= 30
      ? 'Warm conditions raise pest activity, so inspect leaves and border rows during the evening.'
      : 'Continue preventive scouting twice this week for early disease or insect pressure.';

  const fieldAction =
    rainfall > 60
      ? 'Delay heavy machinery work until the soil firms up to reduce compaction risk.'
      : 'Use the next two days for weeding, drainage checks, and plant-by-plant inspection.';

  return {
    title: `${crop} advisory for ${location}`,
    summary: `${farmerName}, this ${season.toLowerCase()} recommendation is based on the field conditions submitted in the form.`,
    confidence: 'Live demo response',
    recommendations: [irrigationAction, nutrientAction, pestAction, fieldAction],
    risks: [
      'Uneven moisture can reduce nutrient uptake and plant consistency.',
      'Short weather swings may increase pest or fungal pressure.',
      'Delayed field observation can turn minor issues into visible crop loss.',
    ],
    nextSteps: [
      'Walk the field and check moisture, drainage, and yellowing patterns.',
      'Inspect 10 sample plants from different sections for pest or disease symptoms.',
      'Update the form again after weather changes to compare the next recommendation.',
    ],
  };
}

router.post('/predict', (request, response) => {
  response.json(buildAdvice(request.body || {}));
});

module.exports = router;
