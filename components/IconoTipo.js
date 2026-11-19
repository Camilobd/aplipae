import { View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { iconoDeTipo, colorDeTipo } from '../constants/iconosTipos';

// El color sale de la categoría del tipo; "grupo" solo se usa si el código no está en el catálogo base
export default function IconoTipo({ codigo, grupo, tamano = 28 }) {
  const color = colorDeTipo(codigo, grupo);
  const lado = tamano + 14;
  return (
    <View
      style={{
        width: lado,
        height: lado,
        borderRadius: lado / 2,
        backgroundColor: color + '22',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <MaterialCommunityIcons name={iconoDeTipo(codigo)} size={tamano} color={color} />
    </View>
  );
}
