import { getAgentState, runAgentCycle } from '@/lib/agent';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export const GET = () => {
  const state = getAgentState();
  return NextResponse.json(state, { status: 200 });
};

export const POST = async () => {
  const result = runAgentCycle();
  const state = getAgentState();
  return NextResponse.json({ result, state }, { status: 200 });
};

