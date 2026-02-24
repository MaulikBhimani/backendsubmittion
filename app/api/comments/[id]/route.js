import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";

export async function PATCH(req, { params }) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { comment } = await req.json();

  if (!comment) return NextResponse.json({ message: "Comment required" }, { status: 400 });

  const existingComment = await prisma.ticketComment.findUnique({
    where: { id: parseInt(id) },
  });

  if (!existingComment) return NextResponse.json({ message: "Comment not found" }, { status: 404 });

  // Only author or MANAGER can edit
  if (existingComment.userId !== user.id && user.role.name !== "MANAGER") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const updated = await prisma.ticketComment.update({
    where: { id: parseInt(id) },
    data: { comment },
    include: {
      user: {
        include: { role: true },
      },
    },
  });

  return NextResponse.json({
    id: updated.id,
    comment: updated.comment,
    user: {
      id: updated.user.id,
      name: updated.user.name,
      email: updated.user.email,
      role: {
        id: updated.user.role.id,
        name: updated.user.role.name,
      },
      created_at: updated.user.createdAt,
    },
    created_at: updated.createdAt,
  });
}

// DELETE /api/comments/:id - Delete comment
export async function DELETE(req, { params }) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const existingComment = await prisma.ticketComment.findUnique({
    where: { id: parseInt(id) },
  });

  if (!existingComment) return NextResponse.json({ message: "Comment not found" }, { status: 404 });

  if (existingComment.userId !== user.id && user.role.name !== "MANAGER") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  await prisma.ticketComment.delete({
    where: { id: parseInt(id) },
  });

  return new NextResponse(null, { status: 204 });
}
