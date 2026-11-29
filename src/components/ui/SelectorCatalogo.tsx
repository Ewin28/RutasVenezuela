import { SelectInput } from "@/components/ui/Field";
import type { OpcionRuta } from "@/lib/rutas";

export function SelectorCatalogo({
  opciones, placeholder = "Selecciona", ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { opciones: OpcionRuta[]; placeholder?: string }) {
  return (
    <SelectInput {...props}>
      <option value="">{placeholder}</option>
      {opciones.map(({ id, nombre }) => <option key={id} value={id}>{nombre}</option>)}
    </SelectInput>
  );
}
