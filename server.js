require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 8080;

// ROUTE: /rates
app.post('/rates', async (req, res) => {
    try {
        const { zip, usage_kwh, account_type } = req.body;

        // Call upstream API (internal rate source)
        const response = await axios.post(
            process.env.UPSTREAM_URL,
            {
                zip,
                usage_kwh,
                account_type
            },
            {
                headers: {
                    "Authorization": `Bearer ${process.env.API_KEY}`,
                    "Content-Type": "application/json"
                }
            }
        );

        const data = response.data;

        // WHITE-LABEL THE RESPONSE
        const sanitized = {
            utility_name: data.utility || data.utility_name,
            state: data.state,
            incumbent_price: data.incumbent_rate || data.incumbent_price,
            offers: data.offers?.map(o => ({
                provider: o.supplier || o.provider,
                term_months: o.term || o.term_months,
                price: o.rate || o.price
            })) || []
        };

        res.json(sanitized);

    } catch (err) {
        console.error("Error calling upstream API:", err.message);

        return res.status(500).json({
            error: true,
            message: "Unable to process request. Please try again."
        });
    }
});

// START THE SERVER
app.listen(PORT, () => {
    console.log(`Andy App API running on port ${PORT}`);
});
