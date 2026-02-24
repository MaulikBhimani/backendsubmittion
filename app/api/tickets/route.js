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

export async function GET(req) {
  const user = verifyToken(req);
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  let where = {};
  if (user.role === "SUPPORT") {
    where = { assignedToId: user.id };
  } else if (user.role === "USER") {
    where = { createdById: user.id };
  }

  const tickets = await prisma.ticket.findMany({
    where,
    include: {
      createdBy: { include: { role: true } },
      assignedTo: { include: { role: true } }
    }
  });

  return NextResponse.json(tickets.map(t => ({
    id: t.id,
    title: t.title,
    description: t.description,
    status: t.status,
    priority: t.priority,
    created_by: {
      id: t.createdBy.id,
      name: t.createdBy.name,
      email: t.createdBy.email,
      role: { id: t.createdBy.role.id, name: t.createdBy.role.name },
      created_at: t.createdBy.createdAt
    },
    assigned_to: t.assignedTo ? {
      id: t.assignedTo.id,
      name: t.assignedTo.name,
      email: t.assignedTo.email,
      role: { id: t.assignedTo.role.id, name: t.assignedTo.role.name },
      created_at: t.assignedTo.createdAt
    } : null,
    created_at: t.createdAt
  })));
}

export async function POST(req) {
  const user = verifyToken(req);
  if (!user || !["USER", "MANAGER"].includes(user.role)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { title, description, priority } = await req.json();

  if (!title || title.length < 5) {
    return NextResponse.json({ message: "Title must be at least 5 characters" }, { status: 400 });
  }
  if (!description || description.length < 10) {
    return NextResponse.json({ message: "Description must be at least 10 characters" }, { status: 400 });
  }
  if (priority && !["LOW", "MEDIUM", "HIGH"].includes(priority)) {
    return NextResponse.json({ message: "Invalid priority" }, { status: 400 });
  }

  const createdById = user.id || 1;

  const ticket = await prisma.ticket.create({
    data: {
      title,
      description,
      priority,
      createdById
    },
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
    id: ticket.id,
    title: ticket.title,
    description: ticket.description,
    status: ticket.status,
    priority: ticket.priority,
    created_by: {
      id: ticket.createdBy.id,
      name: ticket.createdBy.name,
      email: ticket.createdBy.email,
      role: { id: ticket.createdBy.role.id, name: ticket.createdBy.role.name },
      created_at: ticket.createdBy.createdAt
    },
    assigned_to: ticket.assignedTo ? {
      id: ticket.assignedTo.id,
      name: ticket.assignedTo.name,
      email: ticket.assignedTo.email,
      role: { id: ticket.assignedTo.role.id, name: ticket.assignedTo.role.name },
      created_at: ticket.assignedTo.createdAt
    } : null,
    created_at: ticket.createdAt
  }, { status: 201 });
}