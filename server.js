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

  "https://buy.stripe.com/6oU4gza67fc84zWfLZ7ss0A ": 5665597507,
  

  "https://buy.stripe.com/5kQ00jbab4xu8QcdDR7ss0w": 5666015258,
  "https://buy.stripe.com/00wcN56TV0he8Qc2Zd7ss0x": 5666015260,
  "https://buy.stripe.com/5kQfZh4LN1lid6s6bp7ss0y": 5666015261,

  "https://buy.stripe.com/eVqaEXfqr6FC0jGdDR7ss0z": 5665602522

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


