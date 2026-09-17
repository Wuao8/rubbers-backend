import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import Stripe from "stripe";

const app = express();
const PORT = process.env.PORT || 3000;

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);


/* =========================
   PAYMENT LINKS → PRINTFUL
========================= */

const paymentLinks = {

  "https://buy.stripe.com/9B628r4LN7JG8QcczN7ss0g": 5499677874,
  "https://buy.stripe.com/3cIfZh3HJe847M8eHV7ss0n": 5499677876,
  "https://buy.stripe.com/eVq00jdijaVS4zW8jx7ss0i": 5499677878,

  "https://buy.stripe.com/9B6bJ1emnfc8eawgQ37ss0j": 5499670990,
  "https://buy.stripe.com/aFaaEXfqr6FC7M8bvJ7ss0k": 5499670991,
  "https://buy.stripe.com/6oU14n6TV3tqc2o2Zd7ss0l": 5499670992,

  "https://buy.stripe.com/cNi7sLemne84aYk6bp7ss0m": 5503105920

};


/* =========================
   CORS
========================= */

app.use(cors({
  origin: "*",
  methods: ["GET", "POST"],
  credentials: true
}));


/* =========================
   STRIPE WEBHOOK
========================= */

app.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {

    console.log("WEBHOOK HIT");

    const sig = req.headers["stripe-signature"];

    let event;

    try {

      event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET
      );

      console.log("EVENT OK:", event.type);

    } catch (err) {

      console.log("WEBHOOK ERROR:", err.message);
      return res.sendStatus(400);

    }


    if (event.type === "checkout.session.completed") {

      console.log("💰 PAGAMENTO COMPLETATO!");

      const session = event.data.object;

      try {

        const paymentLinkId = session.payment_link;

        const sync_variant_id = paymentLinks[paymentLinkId];

        if (!sync_variant_id) {

          console.log(
            "❌ Payment Link non riconosciuto:",
            paymentLinkId
          );

          return res.sendStatus(400);

        }


        const customer = session.customer_details;


        /* =========================
           CREA ORDINE PRINTFUL
        ========================= */

        const response = await fetch(
          "https://api.printful.com/orders",
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json",
              "Authorization":
                `Bearer ${process.env.PRINTFUL_TOKEN}`
            },

            body: JSON.stringify({

              recipient: {

                name: customer.name,

                email: customer.email,

                address1: customer.address?.line1,

                city: customer.address?.city,

                country_code: customer.address?.country,

                state:
                  customer.address?.state || "NA"

              },

              items: [

                {
                  sync_variant_id: sync_variant_id,
                  quantity: 1
                }

              ]

            })

          }
        );


        const data = await response.json();

        console.log(
          "PRINTFUL RESPONSE:",
          data
        );


      } catch (err) {

        console.log(
          "PRINTFUL ERROR:",
          err
        );

      }

    }


    res.json({ received: true });

  }
);


/* =========================
   JSON
========================= */

app.use(express.json());


/* =========================
   SERVER START
========================= */

app.listen(PORT, () => {

  console.log(
    `🚀 Server attivo su ${PORT}`
  );

});


