import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { transitions } from "@/lib/statusTransition";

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
  const { status } = await req.json();

  if (!["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].includes(status)) {
    return NextResponse.json({ message: "Invalid status" }, { status: 400 });
  }

  const ticket = await prisma.ticket.findUnique({ where: { id } });
  if (!ticket) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  if (!transitions[ticket.status].includes(status)) {
    return NextResponse.json({ 
      message: `Cannot transition from ${ticket.status} to ${status}` 
    }, { status: 400 });
  }

  const updatedTicket = await prisma.ticket.update({
    where: { id },
    data: { status },
    include: {
      createdBy: { include: { role: true } },
      assignedTo: { include: { role: true } }
    }
  });

  await prisma.ticketStatusLog.create({
    data: {
      ticketId: id,
      oldStatus: ticket.status,
      newStatus: status,
      changedById: user.id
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
    assigned_to: updatedTicket.assignedTo ? {
      id: updatedTicket.assignedTo.id,
      name: updatedTicket.assignedTo.name,
      email: updatedTicket.assignedTo.email,
      role: { id: updatedTicket.assignedTo.role.id, name: updatedTicket.assignedTo.role.name },
      created_at: updatedTicket.assignedTo.createdAt
    } : null,
    created_at: updatedTicket.createdAt
  });
}