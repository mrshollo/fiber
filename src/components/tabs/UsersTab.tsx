"use client";

import { useState } from "react";
import { useApp } from "@/context/AppContext";
import type { User } from "@/lib/types";
import {
  Users,
  UserPlus,
  ShieldCheck,
  Shield,
  Search,
  Lock,
  Mail,
  User as UserIcon,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Edit2,
  KeyRound,
  X,
  Save,
  Ban,
  Check,
} from "lucide-react";

const AVAILABLE_ROLES = [
  "SUPER ADMIN",
  "USER",
] as const;

export default function UsersTab() {
  const { users, addUser, updateUser, deleteUser, userRole } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>("ALL");

  // Add User Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addPassword, setAddPassword] = useState("");
  const [addRole, setAddRole] = useState<string>("USER");
  const [addIsActive, setAddIsActive] = useState(true);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState("");

  // Edit User Modal State
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState<string>("");
  const [editIsActive, setEditIsActive] = useState<boolean>(true);
  const [editPassword, setEditPassword] = useState("");
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete User Confirmation Modal
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Notification message
  const [toastMessage, setToastMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const showToast = (text: string, type: "success" | "error" = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  if (userRole !== "SUPER ADMIN") {
    return (
      <div className="p-6 text-center py-16 flex flex-col items-center">
        <Shield className="w-12 h-12 text-red-500/50 mb-3" />
        <h3 className="text-sm font-bold text-foreground">Akses Terbatas</h3>
        <p className="text-xs text-noc-text-secondary mt-1">
          Halaman manajemen pengguna hanya dapat diakses oleh akun Super Admin.
        </p>
      </div>
    );
  }

  // Filter users
  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.role.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole =
      selectedRoleFilter === "ALL" || u.role === selectedRoleFilter;
    return matchesSearch && matchesRole;
  });

  // Handle Add User
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addEmail || !addPassword) {
      setAddError("Email dan password wajib diisi");
      return;
    }
    setAddLoading(true);
    setAddError("");

    const res = await addUser({
      name: addName.trim(),
      email: addEmail.trim(),
      password: addPassword,
      role: addRole,
      isActive: addIsActive,
    });

    setAddLoading(false);
    if (!res.success) {
      setAddError(res.error || "Gagal menambahkan pengguna.");
      return;
    }

    setIsAddModalOpen(false);
    setAddName("");
    setAddEmail("");
    setAddPassword("");
    setAddRole("USER");
    setAddIsActive(true);
    showToast("Pengguna baru berhasil ditambahkan!");
  };

  // Open Edit Modal
  const openEditModal = (u: User) => {
    setEditingUser(u);
    setEditName(u.name);
    setEditRole(u.role);
    setEditIsActive(u.isActive);
    setEditPassword("");
    setEditError("");
  };

  // Handle Edit Submit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    setEditLoading(true);
    setEditError("");

    const updates: Partial<User> & { password?: string } = {
      name: editName.trim(),
      role: editRole,
      isActive: editIsActive,
    };

    if (editPassword.trim()) {
      updates.password = editPassword.trim();
    }

    const res = await updateUser(editingUser.id, updates);
    setEditLoading(false);

    if (!res.success) {
      setEditError(res.error || "Gagal memperbarui pengguna.");
      return;
    }

    setEditingUser(null);
    showToast("Data pengguna berhasil diperbarui!");
  };

  // Handle Quick Toggle Status (Membatasi / Mengaktifkan)
  const handleToggleStatus = async (u: User) => {
    const nextStatus = !u.isActive;
    const res = await updateUser(u.id, { isActive: nextStatus });
    if (res.success) {
      showToast(
        nextStatus
          ? `Akun ${u.name || u.email} diaktifkan.`
          : `Akun ${u.name || u.email} telah dibatasi/dinonaktifkan.`
      );
    } else {
      showToast(res.error || "Gagal mengubah status akses", "error");
    }
  };

  // Handle Delete User
  const handleDeleteConfirm = async () => {
    if (!userToDelete) return;
    setDeleteLoading(true);
    setDeleteError("");

    const res = await deleteUser(userToDelete.id);
    setDeleteLoading(false);

    if (!res.success) {
      setDeleteError(res.error || "Gagal menghapus pengguna.");
      return;
    }

    setUserToDelete(null);
    showToast("Pengguna berhasil dihapus.");
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "SUPER ADMIN":
        return "bg-purple-500/15 text-purple-400 border border-purple-500/30";
      case "USER":
        return "bg-cyan-500/15 text-cyan-400 border border-cyan-500/30";
      default:
        return "bg-slate-500/15 text-slate-400 border border-slate-500/30";
    }
  };

  return (
    <div className="p-4 space-y-4">
      {/* Toast Alert */}
      {toastMessage && (
        <div
          className={`p-3 rounded-lg text-xs flex items-center gap-2 animate-fade-in ${
            toastMessage.type === "success"
              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
              : "bg-red-500/15 text-red-400 border border-red-500/30"
          }`}
        >
          {toastMessage.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Header & Add Button */}
      <div className="flex items-center justify-between pb-2 border-b border-noc-border">
        <div>
          <h2 className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-purple-400" />
            Super Admin Control
          </h2>
          <p className="text-[10px] text-noc-text-secondary">
            Tambah, batasi akses, dan kelola semua akun pengguna
          </p>
        </div>
        <button
          onClick={() => {
            setAddError("");
            setIsAddModalOpen(true);
          }}
          className="btn-cyan text-xs py-1.5 px-3 flex items-center gap-1.5"
          id="btn-add-user-modal"
        >
          <UserPlus className="w-3.5 h-3.5" /> Tambah User
        </button>
      </div>

      {/* Search & Role Filters */}
      <div className="space-y-2">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari user (nama, email, role)..."
            className="noc-input text-xs pl-8 py-2"
            id="input-search-user"
          />
          <Search className="w-3.5 h-3.5 text-noc-text-secondary absolute left-2.5 top-1/2 -translate-y-1/2" />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-noc-text-secondary hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[10px]">
          {["ALL", ...AVAILABLE_ROLES].map((role) => (
            <button
              key={role}
              onClick={() => setSelectedRoleFilter(role)}
              className={`px-2 py-1 rounded transition-colors whitespace-nowrap font-medium ${
                selectedRoleFilter === role
                  ? "bg-noc-cyan text-white font-bold"
                  : "bg-noc-dark text-noc-text-secondary hover:text-foreground border border-noc-border/50"
              }`}
            >
              {role === "ALL" ? `Semua (${users.length})` : role}
            </button>
          ))}
        </div>
      </div>

      {/* Users Count Summary */}
      <div className="grid grid-cols-2 gap-2 text-center text-[10px]">
        <div className="p-2 rounded bg-noc-dark/60 border border-noc-border/40">
          <span className="text-noc-text-secondary block">Total Pengguna</span>
          <span className="text-sm font-bold font-mono text-foreground">
            {users.length}
          </span>
        </div>
        <div className="p-2 rounded bg-noc-dark/60 border border-noc-border/40">
          <span className="text-noc-text-secondary block">Dibatasi / Nonaktif</span>
          <span className="text-sm font-bold font-mono text-red-400">
            {users.filter((u) => !u.isActive).length}
          </span>
        </div>
      </div>

      {/* Users List */}
      <div className="space-y-2.5">
        {filteredUsers.length === 0 ? (
          <div className="text-center py-8 text-xs text-noc-text-secondary/60 flex flex-col items-center">
            <Users className="w-8 h-8 text-noc-text-secondary/30 mb-2" />
            <p>Tidak ada pengguna yang cocok.</p>
          </div>
        ) : (
          filteredUsers.map((u) => (
            <div
              key={u.id}
              className={`p-3 rounded-lg bg-noc-dark/60 border transition-all ${
                u.isActive
                  ? "border-noc-border/60 hover:border-noc-cyan/40"
                  : "border-red-500/30 bg-red-500/5 opacity-80"
              }`}
            >
              {/* Top row: Avatar, Name, Email, Status */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                      u.isActive
                        ? "bg-noc-panel border border-noc-cyan/40 text-noc-cyan"
                        : "bg-red-500/20 border border-red-500/40 text-red-400"
                    }`}
                  >
                    {u.name ? u.name.charAt(0).toUpperCase() : u.email.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-xs font-bold text-foreground truncate">
                        {u.name || "Tanpa Nama"}
                      </h4>
                      {!u.isActive && (
                        <span className="px-1.5 py-0.2 rounded bg-red-500/20 text-red-400 text-[9px] font-bold uppercase tracking-wider">
                          Dibatasi
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-noc-text-secondary font-mono truncate">
                      {u.email}
                    </p>
                  </div>
                </div>

                {/* Role Badge */}
                <span
                  className={`text-[9px] font-bold px-2 py-0.5 rounded tracking-wider shrink-0 ${getRoleBadge(
                    u.role
                  )}`}
                >
                  {u.role}
                </span>
              </div>

              {/* Bottom Actions Row */}
              <div className="mt-3 pt-2 border-t border-noc-border/40 flex items-center justify-between gap-2">
                {/* Toggle Active / Restrict */}
                <button
                  onClick={() => handleToggleStatus(u)}
                  className={`text-[10px] font-semibold px-2 py-1 rounded flex items-center gap-1 transition-colors ${
                    u.isActive
                      ? "text-red-400 hover:bg-red-500/10 border border-red-500/20"
                      : "text-emerald-400 hover:bg-emerald-500/10 border border-emerald-500/20"
                  }`}
                  title={u.isActive ? "Batasi akses login pengguna ini" : "Buka batasan dan aktifkan kembali"}
                >
                  {u.isActive ? (
                    <>
                      <Ban className="w-3 h-3" /> Batasi Akses
                    </>
                  ) : (
                    <>
                      <Check className="w-3 h-3" /> Aktifkan
                    </>
                  )}
                </button>

                <div className="flex items-center gap-1.5">
                  {/* Edit Button */}
                  <button
                    onClick={() => openEditModal(u)}
                    className="text-[10px] text-noc-cyan hover:bg-noc-cyan/10 border border-noc-cyan/30 px-2 py-1 rounded flex items-center gap-1 transition-colors"
                    title="Ubah data user atau reset password"
                  >
                    <Edit2 className="w-3 h-3" /> Edit
                  </button>

                  {/* Delete Button */}
                  <button
                    onClick={() => {
                      setUserToDelete(u);
                      setDeleteError("");
                    }}
                    className="text-[10px] text-noc-text-secondary hover:text-red-400 hover:bg-red-500/10 border border-noc-border/60 px-2 py-1 rounded transition-colors"
                    title="Hapus user"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ===== MODAL: TAMBAH USER ===== */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[2000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl bg-noc-panel border border-noc-border shadow-2xl p-5 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between border-b border-noc-border pb-3">
              <h3 className="text-xs font-bold text-foreground flex items-center gap-2 uppercase tracking-wider">
                <UserPlus className="w-4 h-4 text-noc-cyan" /> Tambah User Baru
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-noc-text-secondary hover:text-foreground text-sm"
              >
                ✕
              </button>
            </div>

            {addError && (
              <div className="p-2.5 rounded bg-red-500/15 border border-red-500/30 text-xs text-red-400">
                {addError}
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div>
                <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={addName}
                    onChange={(e) => setAddName(e.target.value)}
                    placeholder="Budi Prakoso"
                    className="noc-input text-xs pl-8"
                    required
                  />
                  <UserIcon className="w-3.5 h-3.5 text-noc-text-secondary absolute left-2.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
                  Alamat Email
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={addEmail}
                    onChange={(e) => setAddEmail(e.target.value)}
                    placeholder="budi@bekasifiber.id"
                    className="noc-input text-xs pl-8"
                    required
                  />
                  <Mail className="w-3.5 h-3.5 text-noc-text-secondary absolute left-2.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
                  Password
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={addPassword}
                    onChange={(e) => setAddPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="noc-input text-xs pl-8"
                    required
                  />
                  <Lock className="w-3.5 h-3.5 text-noc-text-secondary absolute left-2.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
                  Role / Hak Akses
                </label>
                <select
                  value={addRole}
                  onChange={(e) => setAddRole(e.target.value)}
                  className="noc-select text-xs"
                >
                  {AVAILABLE_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Aktif / Dibatasi */}
              <div className="flex items-center justify-between p-2.5 rounded bg-noc-dark/60 border border-noc-border/50">
                <span className="text-xs text-noc-text-secondary">
                  Status Akun
                </span>
                <button
                  type="button"
                  onClick={() => setAddIsActive(!addIsActive)}
                  className={`text-xs px-2.5 py-1 rounded font-bold transition-colors ${
                    addIsActive
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                      : "bg-red-500/20 text-red-400 border border-red-500/40"
                  }`}
                >
                  {addIsActive ? "Aktif" : "Dibatasi"}
                </button>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="btn-outline text-xs py-2 px-3"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={addLoading}
                  className="btn-cyan text-xs py-2 px-4 disabled:opacity-40 flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  {addLoading ? "Menyimpan..." : "Simpan User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== MODAL: EDIT USER ===== */}
      {editingUser && (
        <div className="fixed inset-0 z-[2000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl bg-noc-panel border border-noc-border shadow-2xl p-5 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between border-b border-noc-border pb-3">
              <h3 className="text-xs font-bold text-foreground flex items-center gap-2 uppercase tracking-wider">
                <Edit2 className="w-4 h-4 text-noc-cyan" /> Edit Pengguna
              </h3>
              <button
                onClick={() => setEditingUser(null)}
                className="text-noc-text-secondary hover:text-foreground text-sm"
              >
                ✕
              </button>
            </div>

            {editError && (
              <div className="p-2.5 rounded bg-red-500/15 border border-red-500/30 text-xs text-red-400">
                {editError}
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-3">
              <div>
                <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
                  Email (Tidak dapat diubah)
                </label>
                <input
                  type="email"
                  value={editingUser.email}
                  disabled
                  className="noc-input text-xs opacity-60 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="noc-input text-xs"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
                  Role / Hak Akses
                </label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="noc-select text-xs"
                >
                  {AVAILABLE_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-noc-text-secondary uppercase tracking-widest mb-1 font-medium">
                  Reset Password (Kosongkan jika tidak diubah)
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="Password baru..."
                    className="noc-input text-xs pl-8"
                  />
                  <KeyRound className="w-3.5 h-3.5 text-noc-text-secondary absolute left-2.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              {/* Status Akses Toggle */}
              <div className="flex items-center justify-between p-2.5 rounded bg-noc-dark/60 border border-noc-border/50">
                <div>
                  <span className="text-xs text-foreground font-semibold block">
                    Batasi Akses Akun
                  </span>
                  <span className="text-[10px] text-noc-text-secondary">
                    Jika dibatasi, pengguna tidak dapat login
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditIsActive(!editIsActive)}
                  className={`text-xs px-2.5 py-1 rounded font-bold transition-colors ${
                    editIsActive
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                      : "bg-red-500/20 text-red-400 border border-red-500/40"
                  }`}
                >
                  {editIsActive ? "Aktif" : "Dibatasi"}
                </button>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="btn-outline text-xs py-2 px-3"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="btn-cyan text-xs py-2 px-4 disabled:opacity-40 flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  {editLoading ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== MODAL: DELETE CONFIRMATION ===== */}
      {userToDelete && (
        <div className="fixed inset-0 z-[2000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl bg-noc-panel border border-red-500/40 shadow-2xl p-5 space-y-4 animate-fade-in">
            <div className="flex items-center gap-2.5 text-red-400 border-b border-noc-border pb-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider">
                Konfirmasi Hapus Pengguna
              </h3>
            </div>

            {deleteError && (
              <div className="p-2.5 rounded bg-red-500/15 border border-red-500/30 text-xs text-red-400">
                {deleteError}
              </div>
            )}

            <p className="text-xs text-noc-text-secondary leading-relaxed">
              Apakah Anda yakin ingin menghapus akun{" "}
              <strong className="text-foreground">{userToDelete.name || userToDelete.email}</strong>{" "}
              ({userToDelete.email})? Tindakan ini tidak dapat dibatalkan.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                className="btn-outline text-xs py-2 px-3"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleteLoading}
                className="btn-danger text-xs py-2 px-4 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deleteLoading ? "Menghapus..." : "Hapus Pengguna"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
