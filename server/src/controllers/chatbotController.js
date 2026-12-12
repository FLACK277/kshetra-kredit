const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');

const RESPONSES = {
  en: {
    createLoan: {
      keywords: ['create', 'request', 'borrow', 'apply', 'new loan'],
      message:
        'To create a loan request:\n\n1. Log in as a Borrower and open your Dashboard.\n2. Click "Request New Loan".\n3. Enter an amount between ₹2,000 and ₹1,00,000, choose a repayment term (1–36 months), and describe your purpose.\n4. Submit to list it immediately on the Marketplace.',
      suggestions: [
        'How do I check my repayment schedule?',
        'How do I view my loan statistics?',
        'What is a trust score?'
      ]
    },
    repayment: {
      keywords: ['repay', 'schedule', 'installment', 'payment', 'due'],
      message:
        'Once your loan is 100% funded, Kshetra Kredit automatically generates a monthly repayment schedule at 8% p.a. simple interest.\n\nGo to your Borrower Dashboard → Repayment Schedule and click "Pay Installment" to mark an installment paid and boost your Trust & Credit Scores.',
      suggestions: [
        'How do I create a loan request?',
        'What is a trust score?',
        'How do I view my loan statistics?'
      ]
    },
    stats: {
      keywords: ['stat', 'score', 'trust', 'credit'],
      message:
        'Your Borrower Dashboard displays Total Borrowed, Active Loans, Total Repaid, Trust Score (0–100), and Credit Score (300–850). Paying installments on time increases your Trust Score and Credit Score.',
      suggestions: [
        'What are the interest rates?',
        'How do I check my repayment schedule?',
        'How do I create a loan request?'
      ]
    },
    interest: {
      keywords: ['interest', 'rate', 'return', '8%', 'apr'],
      message:
        'All community loans on Kshetra Kredit use a transparent fixed 8% per annum simple interest rate with no hidden fees. Lenders earn 8% p.a. proportional to their funded slices.',
      suggestions: [
        'How do I invest money in loans?',
        'How do I create a loan request?',
        'How do I check my repayment schedule?'
      ]
    },
    invest: {
      keywords: ['invest', 'fund', 'lender', 'slice', 'return', 'marketplace'],
      message:
        'To invest as a Lender:\n\n1. Open the Marketplace or Slices page.\n2. Review borrower Trust & Credit Scores and loan purposes.\n3. Click "Fund This Loan" and contribute any slice starting at ₹100.\n4. Track your slices and earned repayments on the My Investments page.',
      suggestions: [
        'How do I view my loan statistics?',
        'How do I create a loan request?',
        'How do I check my repayment schedule?'
      ]
    },
    default: {
      message:
        'Hi! I am the Kshetra Kredit Assistant. Ask me about creating a loan request, funding loan slices, repayment schedules, or Trust & Credit scores.',
      suggestions: [
        'How do I create a loan request?',
        'How do I check my repayment schedule?',
        'How do I view my loan statistics?',
        'How do I invest money in loans?'
      ]
    }
  },
  hi: {
    createLoan: {
      keywords: ['बना', 'लोन अनुरोध', 'उधार', 'create', 'request', 'borrow'],
      message:
        'लोन अनुरोध बनाने के लिए:\n\n1. उधारकर्ता (Borrower) के रूप में लॉगिन करें और डैशबोर्ड खोलें।\n2. "नया लोन अनुरोध" पर क्लिक करें।\n3. ₹2,000 से ₹1,00,000 के बीच राशि, चुकौती अवधि (1–36 महीने) और उद्देश्य दर्ज करें।\n4. सबमिट करने पर आपका अनुरोध तुरंत मार्केटप्लेस पर लाइव हो जाएगा।',
      suggestions: [
        'मैं अपना चुकौती कार्यक्रम कैसे देख सकता हूं?',
        'मैं अपने लोन आंकड़े कैसे देख सकता हूं?',
        'मैं लोन में पैसा कैसे निवेश कर सकता हूं?'
      ]
    },
    repayment: {
      keywords: ['चुकौती', 'कार्यक्रम', 'किस्त', 'भुगतान', 'repay', 'schedule'],
      message:
        'जैसे ही आपका लोन 100% फंड होता है, क्षेत्र क्रेडिट 8% वार्षिक साधारण ब्याज पर मासिक चुकौती कार्यक्रम बनाता है। डैशबोर्ड पर "Pay Installment" क्लिक करके किस्त चुकाएं और अपना ट्रस्ट स्कोर बढ़ाएं।',
      suggestions: [
        'मैं लोन अनुरोध कैसे बना सकता हूं?',
        'मैं अपने लोन आंकड़े कैसे देख सकता हूं?'
      ]
    },
    stats: {
      keywords: ['आंकड़े', 'ट्रस्ट', 'क्रेडिट', 'स्कोर', 'stat', 'score'],
      message:
        'आपके डैशबोर्ड में कुल उधार, सक्रिय लोन, चुकाई गई राशि, ट्रस्ट स्कोर (0–100) और क्रेडिट स्कोर (300–850) दिखते हैं। समय पर किस्त चुकाने से आपका स्कोर बढ़ता है।',
      suggestions: [
        'ब्याज दर क्या है?',
        'मैं अपना चुकौती कार्यक्रम कैसे देख सकता हूं?',
        'मैं लोन अनुरोध कैसे बना सकता हूं?'
      ]
    },
    interest: {
      keywords: ['ब्याज', 'दर', 'रिटर्न', 'interest', 'rate', '8%'],
      message:
        'क्षेत्र क्रेडिट पर सभी सामुदायिक लोनों पर बिना किसी छिपे शुल्क के 8% वार्षिक साधारण ब्याज दर लागू होती है।',
      suggestions: [
        'मैं लोन में पैसा कैसे निवेश कर सकता हूं?',
        'मैं लोन अनुरोध कैसे बना सकता हूं?'
      ]
    },
    invest: {
      keywords: ['निवेश', 'फंड', 'उधारदाता', 'मार्केटप्लेस', 'invest', 'fund'],
      message:
        'उधारदाता के रूप में निवेश करने के लिए मार्केटप्लेस पर जाएं, उधारकर्ता का ट्रस्ट स्कोर देखें और ₹100 से शुरू होने वाले स्लाइस में लोन को फंड करें। अपने निवेश पेज पर रिटर्न ट्रैक करें।',
      suggestions: [
        'मैं लोन अनुरोध कैसे बना सकता हूं?',
        'मैं अपना चुकौती कार्यक्रम कैसे देख सकता हूं?'
      ]
    },
    default: {
      message:
        'नमस्ते! मैं क्षेत्र क्रेडिट सहायक हूं। आप मुझसे लोन अनुरोध, स्लाइस फंडिंग, चुकौती कार्यक्रम और ट्रस्ट स्कोर के बारे में पूछ सकते हैं।',
      suggestions: [
        'मैं लोन अनुरोध कैसे बना सकता हूं?',
        'मैं अपना चुकौती कार्यक्रम कैसे देख सकता हूं?',
        'मैं अपने लोन आंकड़े कैसे देख सकता हूं?',
        'मैं लोन में पैसा कैसे निवेश कर सकता हूं?'
      ]
    }
  }
};

function getRuleBasedReply(message, language) {
  const lang = language === 'hi' ? 'hi' : 'en';
  const pack = RESPONSES[lang];
  const normalized = message.toLowerCase();

  for (const key of ['createLoan', 'repayment', 'interest', 'stats', 'invest']) {
    if (pack[key].keywords.some((kw) => normalized.includes(kw.toLowerCase()))) {
      return {
        message: pack[key].message,
        suggestions: pack[key].suggestions,
        source: 'assistant'
      };
    }
  }

  return {
    message: pack.default.message,
    suggestions: pack.default.suggestions,
    source: 'assistant'
  };
}

const sendMessage = asyncHandler(async (req, res) => {
  const { message, language = 'en' } = req.body;

  if (env.OPENAI_API_KEY) {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: `You are Kshetra Kredit Assistant, a helpful guide for a community P2P micro-lending platform in India (INR). Reply concisely in ${
                language === 'hi' ? 'Hindi' : 'English'
              }.`
            },
            { role: 'user', content: message.trim() }
          ],
          max_tokens: 300,
          temperature: 0.6
        })
      });
      if (response.ok) {
        const data = await response.json();
        const text = data?.choices?.[0]?.message?.content;
        if (text) {
          return res.status(200).json({
            message: text,
            suggestions: getRuleBasedReply(message, language).suggestions,
            source: 'openai'
          });
        }
      }
    } catch (_err) {
      // Fall back cleanly to deterministic bilingual assistant
    }
  }

  const reply = getRuleBasedReply(message, language);
  return res.status(200).json(reply);
});

module.exports = { sendMessage };
