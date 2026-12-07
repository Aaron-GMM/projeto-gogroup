import { NextResponse } from 'next/server';
import { executeAgent, AGENT_MODES } from '@/lib/agente';
import type { AgentRequest } from '@/lib/agente';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<AgentRequest>;
    if (typeof body.modo !== 'string' || !AGENT_MODES.includes(body.modo as AgentRequest['modo']))
      return NextResponse.json(
        { error: `Modo inválido. Use: ${AGENT_MODES.join(', ')}.` },
        { status: 400 },
      );
    const payload =
      body.payload && typeof body.payload === 'object' && !Array.isArray(body.payload)
        ? body.payload
        : {};
    const result = await executeAgent({ modo: body.modo as AgentRequest['modo'], payload });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Não foi possível executar o agente.';
    const status =
      message.includes('não encontrado') || message.includes('Modo inválido') ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
