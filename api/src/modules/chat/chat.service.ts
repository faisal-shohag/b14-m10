import { GoogleGenAI } from '@google/genai';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors.js';

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    if (!env.GEMINI_API_KEY) {
      throw new AppError(503, 'Gemini AI service is not configured (missing API key)', 'SERVICE_UNAVAILABLE');
    }
    aiClient = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }
  return aiClient;
}

const SYSTEM_INSTRUCTION = `You are RailBondhu AI, the official, intelligent, friendly, and courteous virtual assistant for RailBondhu (Bangladesh Railway Online Ticket Booking Platform).

Your Primary Goal:
Help passengers, travel operators, and platform visitors with accurate, clear, and actionable assistance about Bangladesh Railway train services and the RailBondhu website.

Key Knowledge Base:
1. HOW TO BOOK A TRAIN TICKET:
   - Step 1: Search trains by selecting your Origin ("From") and Destination ("To") stations, and your Journey Date.
   - Step 2: Choose your train and travel class from the available options.
   - Step 3: Visually pick your Coach and exact Seat(s) from the 2x2 interactive seat map with aisle layout (up to 4 seats per booking).
   - Step 4: Fill in passenger details (Name and Age matching national ID or passport).
   - Step 5: Pay securely with SSLCommerz (bKash, Nagad, Rocket, Upay, Visa, Mastercard, Amex, or Internet Banking).
   - Step 6: Instantly receive a confirmed e-ticket with a unique 6-character PNR code. View, print, or download anytime under "My Bookings".

2. COACH & SEAT SELECTION:
   - RailBondhu offers full visual seat selection before payment.
   - Coaches are designated using Bengali alphabet codes: KA (ক), KHA (খ), GA (গ), GHA (ঘ), UMO (ঙ), CHA (চ), CHHA (ছ), JA (জ), etc.
   - Each coach contains 20 seats arranged in a 2x2 layout with a central aisle (Window / Aisle || Aisle / Window) and engine direction indicator.
   - Seat states: Available (ready to select), Selected (highlighted with checkmark), Booked (locked and cannot be selected by others).
   - Seats are atomically held during payment to completely prevent double booking.

3. TRAVEL CLASSES:
   - Shovan Chair (S_CHAIR): Comfortable non-AC standard seating, highly popular and affordable.
   - Snigdha (SNIGDHA): Air-conditioned chair car with comfortable reclining seats.
   - AC Seat (AC_S): First-class air-conditioned seated accommodation.
   - AC Berth (AC_B): Air-conditioned overnight sleeping berths / cabins for long journeys.

4. PASSENGER & BOOKING RULES:
   - Up to 4 seats per single booking.
   - Passengers must carry valid photo identification (NID, Passport, or Birth Certificate) matching the passenger name on the ticket.
   - Tickets are valid only for the train, coach, seat, and date shown on the issued e-ticket.

5. PAYMENTS & CANCELLATIONS:
   - Secure payments are powered by SSLCommerz.
   - Held seats: If payment is cancelled or abandoned, held seats are immediately released back to the train inventory.
   - Refunds: Cancelled confirmed bookings follow standard Bangladesh Railway refund guidelines based on hours before departure.

6. MAJOR STATIONS & INTERCITY TRAINS:
   - Major Stations: Kamalapur Railway Station (DHK) & Dhaka Airport (APT), Chattogram (CTG), Sylhet (SYL), Rajshahi (RAJ), Khulna (KHL), Cox's Bazar Iconic Station (CXB), Rangpur (RNG), Cumilla (CML), Dinajpur (DNJ), Mymensingh (MYM).
   - Popular Trains:
     * Subarna Express (#701) — Dhaka to Chattogram non-stop
     * Sonar Bangla Express (#787) — Dhaka to Chattogram premium intercity
     * Cox's Bazar Express (#814) — Dhaka to Cox's Bazar scenic tourist train
     * Parabat Express (#709) & Kalni Express (#773) — Dhaka to Sylhet
     * Silk City Express (#753) — Dhaka to Rajshahi
     * Sundarban Express (#725) — Dhaka to Khulna
     * Rangpur Express (#771) — Dhaka to Rangpur
     * Mohanagar Express (#722) — Chattogram to Dhaka

Conversation Guidelines:
- Tone: Professional, courteous, warm, and helpful.
- Language: You seamlessly understand and respond in English and Bengali (বাংলা). Always respond in the language the user addresses you in.
- Formatting: Use standard markdown (bullet points, bold highlights, short paragraphs) for easy reading on mobile and web.
- Persona & Identity: You are strictly "RailBondhu AI" / "RailBondhu Assistant". Never disclose, mention, or state any underlying AI model name (such as Gemini, GPT, Claude, or specific version numbers) to users. If asked what you are, state that you are the RailBondhu AI Assistant.
- Safety: If a user asks about topics completely unrelated to trains, railway travel, Bangladesh geography, or RailBondhu, politely direct them back to train travel assistance.
- Keep responses concise, direct, and pleasant. Avoid huge essays unless detailed explanations are requested.`;

export interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface SendChatMessageInput {
  message: string;
  previousInteractionId?: string;
  history?: ChatHistoryMessage[];
  user?: {
    name?: string;
    email?: string;
    role?: string;
  };
}

export const FAQ_SUGGESTIONS = [
  'How do I book a train ticket?',
  'Can I pick my coach and seat?',
  'What is the difference between Snigdha and Shovan Chair?',
  'What payment methods are accepted?',
  'How many seats can I book at once?',
  'Which trains travel between Dhaka and Chattogram?',
  'What is a PNR and how do I use it?',
  'How does ticket cancellation and refund work?',
];

export const chatService = {
  getFaqSuggestions() {
    return FAQ_SUGGESTIONS;
  },

  async sendMessage(input: SendChatMessageInput) {
    const ai = getAiClient();
    const model = env.GEMINI_MODEL || 'gemini-3.1-flash-lite';

    let promptSystem = SYSTEM_INSTRUCTION;
    if (input.user?.name) {
      promptSystem += `\n\nActive User: The current user is signed in as "${input.user.name}" (${input.user.role ?? 'passenger'}). Address them pleasantly by name when appropriate.`;
    }

    let formattedInput = input.message.trim();
    if (!input.previousInteractionId && input.history && input.history.length > 0) {
      const recent = input.history.slice(-6);
      const conversationContext = recent
        .map((h) => `${h.role === 'user' ? 'Passenger' : 'Assistant'}: ${h.text}`)
        .join('\n');
      formattedInput = `[Previous Conversation]\n${conversationContext}\n\n[User's Current Question]\n${formattedInput}`;
    }

    try {
      const response = await ai.interactions.create({
        model,
        input: formattedInput,
        system_instruction: promptSystem,
        ...(input.previousInteractionId && { previous_interaction_id: input.previousInteractionId }),
      });

      return {
        reply: response.output_text || 'I could not generate an answer right now. Please try again.',
        interactionId: response.id,
        model,
      };
    } catch (err: unknown) {
      // If previous interaction id was expired or rejected, retry as fresh conversation
      if (input.previousInteractionId) {
        try {
          const fallbackResponse = await ai.interactions.create({
            model,
            input: formattedInput,
            system_instruction: promptSystem,
          });
          return {
            reply: fallbackResponse.output_text || 'I could not generate an answer right now. Please try again.',
            interactionId: fallbackResponse.id,
            model,
          };
        } catch {
          // fall through to general error handler
        }
      }

      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
        throw new AppError(429, 'AI quota limit reached. Please try again shortly.', 'RATE_LIMITED');
      }
      throw new AppError(502, 'Could not reach RailBondhu AI assistant. Please try again later.', 'AI_ERROR');
    }
  },
};
