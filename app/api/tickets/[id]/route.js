import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

function verifyToken(req) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return null;
  
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

export async function GET(req, context) {
  const user = verifyToken(req);
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const parsedId = parseInt(id);

  const ticket = await prisma.ticket.findUnique({
    where: { id: parsedId }
  });

  if (!ticket) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  return NextResponse.json(ticket);
}

export async function DELETE(req, { params }) {
  const user = verifyToken(req);
  if (!user || user.role !== "MANAGER") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const id = parseInt(params.id);
  await prisma.ticket.delete({ where: { id } });
  
  return new NextResponse(null, { status: 204 });
}