export default function AccessDenied() {
  return (
    <div className="rounded-xl bg-white p-8 text-center shadow">
      <p className="text-lg font-bold text-red-700">Acesso negado</p>
      <p className="mt-2 text-sm text-slate-500">
        Sua função não tem permissão para acessar esta área. O acesso foi
        registrado.
      </p>
    </div>
  );
}
