import { useAuth } from '@/auth/hooks/useAuth';
import { Tarjeta } from '@/components';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';

export function CuentaPage() {
    const { usuario } = useAuth();

    if (!usuario) {
        return null;
    }

    const filas: [string, string][] = [
        ['Nombre', usuario.nombre_completo],
        ['Correo', usuario.email],
        ['Teléfono', usuario.telefono ?? '—'],
        ['Roles', usuario.roles.join(', ') || 'Sin rol'],
    ];

    return (
        <>
            <EncabezadoPagina titulo="Mi cuenta" descripcion="Tus datos personales." />
            <Tarjeta className="max-w-xl">
                <dl className="divide-y divide-borde">
                    {filas.map(([etiqueta, valor]) => (
                        <div key={etiqueta} className="grid grid-cols-3 gap-4 py-3">
                            <dt className="text-texto-suave">{etiqueta}</dt>
                            <dd className="col-span-2 font-medium">{valor}</dd>
                        </div>
                    ))}
                </dl>
            </Tarjeta>
        </>
    );
}
