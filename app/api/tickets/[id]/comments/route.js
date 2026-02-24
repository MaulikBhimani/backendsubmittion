import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";

export async function POST(req, { params }) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { comment } = await req.json();

  if (!comment) return NextResponse.json({ message: "Comment required" }, { status: 400 });

  const ticket = await prisma.ticket.findUnique({ 
    where: { id: parseInt(id) },
    include: { createdBy: true, assignedTo: true }
  });
  if (!ticket) return NextResponse.json({ message: "Ticket not found" }, { status: 404 });

  if (user.role.name === "SUPPORT" && ticket.assignedToId !== user.id) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }
  if (user.role.name === "USER" && ticket.createdById !== user.id) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const newComment = await prisma.ticketComment.create({
    data: {
      ticketId: parseInt(id),
      userId: user.id,
      comment,
    },
    include: {
      user: {
        include: { role: true },
      },
    },
  });

  return NextResponse.json(
    {
      id: newComment.id,
      comment: newComment.comment,
      user: {
        id: newComment.user.id,
        name: newComment.user.name,
        email: newComment.user.email,
        role: {
          id: newComment.user.role.id,
          name: newComment.user.role.name,
        },
        created_at: newComment.user.createdAt,
      },
      created_at: newComment.createdAt,
    },
    { status: 201 }
  );
}

export async function GET(req, { params }) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const ticket = await prisma.ticket.findUnique({ 
    where: { id: parseInt(id) },
    include: { createdBy: true, assignedTo: true }
  });
  if (!ticket) return NextResponse.json({ message: "Ticket not found" }, { status: 404 });

  if (user.role.name === "SUPPORT" && ticket.assignedToId !== user.id) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }
  if (user.role.name === "USER" && ticket.createdById !== user.id) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const comments = await prisma.ticketComment.findMany({
    where: { ticketId: parseInt(id) },
    include: {
      user: {
        include: { role: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(
    comments.map((c) => ({
      id: c.id,
      comment: c.comment,
      user: {
        id: c.user.id,
        name: c.user.name,
        email: c.user.email,
        role: {
          id: c.user.role.id,
          name: c.user.role.name,
        },
        created_at: c.user.createdAt,
      },
      created_at: c.createdAt,
    }))
  );
}
