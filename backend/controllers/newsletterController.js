const nodemailer = require('nodemailer');
const Newsletter = require('../models/Newsletter');

function buildTransporter() {
  const host = process.env.EMAIL_HOST;
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  if (!host || !user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port: Number(process.env.EMAIL_PORT || 587),
    secure: Number(process.env.EMAIL_PORT || 587) === 465,
    auth: { user, pass }
  });
}

async function sendWelcomeEmail(subscriber) {
  const transporter = buildTransporter();
  if (!transporter) return;

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: subscriber.email,
    subject: 'Your TechNova welcome discount',
    text: `Thanks for subscribing, ${subscriber.name || 'friend'}! Your coupon code is ${subscriber.couponCode}.`,
    html: `<p>Thanks for subscribing, ${subscriber.name || 'friend'}!</p><p>Your coupon code is <strong>${subscriber.couponCode}</strong>.</p>`
  });
}

exports.subscribe = async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const name = String(req.body.name || '').trim();
    const source = String(req.body.source || 'homepage').trim();

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const subscriber = await Newsletter.findOneAndUpdate(
      { email },
      {
        $set: {
          name,
          source,
          status: 'subscribed',
          couponCode: 'NOVA15',
          lastSentAt: new Date()
        }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    try {
      await sendWelcomeEmail(subscriber);
    } catch (mailError) {
      console.warn('Newsletter email not sent:', mailError.message);
    }

    res.status(201).json({
      success: true,
      subscriber,
      couponCode: subscriber.couponCode,
      message: 'Subscribed successfully'
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.listSubscribers = async (req, res) => {
  try {
    const subscribers = await Newsletter.find().sort({ createdAt: -1 });
    res.json({ success: true, subscribers });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.unsubscribe = async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const subscriber = await Newsletter.findOneAndUpdate(
      { email },
      { $set: { status: 'unsubscribed' } },
      { new: true }
    );

    if (!subscriber) {
      return res.status(404).json({ message: 'Subscriber not found' });
    }

    res.json({ success: true, subscriber });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
