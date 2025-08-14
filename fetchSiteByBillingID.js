const express = require('express');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
app.use(express.json()); // Parse JSON body
app.use(cors()); // Allow API calls from anywhere

const DRUID_API_URL = 'http://foottraffic-admaxim-com-110786623.us-east-1.elb.amazonaws.com:8082/druid/v2/';

app.post('/fetchSiteByBillingID', async (req, res) => {
  try {
    const { billingId, startDate, endDate } = req.body;

    if (!billingId || !startDate || !endDate) {
      return res.status(400).json({ error: 'billingId, startDate, and endDate are required' });
    }

    const requestBody = {
      queryType: "groupBy",
      dataSource: "admaxim_request_analytics",
      granularity: "day",
      dimensions: ["site"],
      filter: {
        type: "and",
        fields: [
          {
            type: "regex",
            dimension: "billingid",
            value: billingId,
            pattern: `.*${billingId}.*`
          }
        ]
      },
      aggregations: [
        {
          type: "longSum",
          name: "total_nserv_count",
          fieldName: "nserv_sum"
        }
      ],
      intervals: [`${startDate}/${endDate}`]
    };

    const response = await axios.post(DRUID_API_URL, requestBody, {
      headers: { 'Content-Type': 'application/json' }
    });

    const sites = response.data.map(item => item.event.site);
    const filePath = path.join(__dirname, 'druid-sites.txt');
    fs.writeFileSync(filePath, sites.join('\n'), 'utf8');

    res.download(filePath, 'druid-sites.txt', (err) => {
      if (err) {
        console.error('File download error:', err);
      }
      // Optional: Delete file after download
      // fs.unlinkSync(filePath);
    });

  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: 'Failed to fetch data from Druid API' });
  }
});

// Port for local and cloud environments
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
