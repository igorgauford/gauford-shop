"use server";

import { Telegraf } from "telegraf";

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN as string);

export async function sendMessage(message: string, chatId: string) {
  try {
    const res = await bot.telegram.sendMessage(chatId, message);
  } catch (error) {
    return error;
  }
}
