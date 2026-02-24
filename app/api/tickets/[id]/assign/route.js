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

export async function PATCH(req, { params }) {
  const user = verifyToken(req);
  if (!user || !["MANAGER", "SUPPORT"].includes(user.role)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const id = parseInt(params.id);
  const { userId } = await req.json();

  const assignUser = await prisma.user.findUnique({ 
    where: { id: userId },
    include: { role: true }
  });
  
  if (!assignUser) {
    return NextResponse.json({ message: "User not found" }, { status: 404 });
  }
  
  if (assignUser.role.name === "USER") {
    return NextResponse.json({ message: "Cannot assign ticket to USER role" }, { status: 400 });
  }

  const ticket = await prisma.ticket.findUnique({ where: { id } });
  if (!ticket) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const updatedTicket = await prisma.ticket.update({
    where: { id },
    data: { assignedToId: userId },
    include: {
      createdBy: {
        include: { role: true }
      },
      assignedTo: {
        include: { role: true }
      }
    }
  });

  return NextResponse.json({
    id: updatedTicket.id,
    title: updatedTicket.title,
    description: updatedTicket.description,
    status: updatedTicket.status,
    priority: updatedTicket.priority,
    created_by: {
      id: updatedTicket.createdBy.id,
      name: updatedTicket.createdBy.name,
      email: updatedTicket.createdBy.email,
      role: { id: updatedTicket.createdBy.role.id, name: updatedTicket.createdBy.role.name },
      created_at: updatedTicket.createdBy.createdAt
    },
    assigned_to: {
      id: updatedTicket.assignedTo.id,
      name: updatedTicket.assignedTo.name,
      email: updatedTicket.assignedTo.email,
      role: { id: updatedTicket.assignedTo.role.id, name: updatedTicket.assignedTo.role.name },
      created_at: updatedTicket.assignedTo.createdAt
    },
    created_at: updatedTicket.createdAt
  });
}