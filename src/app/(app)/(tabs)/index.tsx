// ─────────────────────────────────────────────────────────────
//  Inicio / Catálogo: resumen de ventas + productos desde la API REST
// ─────────────────────────────────────────────────────────────
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConnectionBanner } from '@/components/ConnectionBanner';
import { ProductCard } from '@/components/ProductCard';
import { ErrorView, LoadingView } from '@/components/ui/Estados';
import { colors, formatoSoles, gradients, radius, shadow } from '@/config/theme';
import { Producto } from '@/domain/entities/Producto';
import { useAuth } from '@/presentation/context/AuthContext';
import { useProductos } from '@/presentation/context/ProductosContext';
import { usePedidos } from '@/presentation/hooks/usePedidos';

const CATEGORIAS = ['Todos', 'Smartphones', 'Tablets', 'Accesorios'];
const ANCHO_MAX = 760;

export default function CatalogoScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { usuario } = useAuth();
  const { productos, cargando, error, desdeCache, recargar } = useProductos();
  const { pedidos } = usePedidos();
  const [categoria, setCategoria] = useState('Todos');
  const [busqueda, setBusqueda] = useState('');

  const anchoContenido = Math.min(width, ANCHO_MAX);
  const columnas = anchoContenido > 600 ? 3 : 2;
  const anchoCard = (anchoContenido - 40 - 12 * (columnas - 1)) / columnas;

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter(
      (p) =>
        (categoria === 'Todos' || p.categoria === categoria) &&
        (!q || p.nombre.toLowerCase().includes(q) || p.marca.toLowerCase().includes(q)),
    );
  }, [productos, categoria, busqueda]);

  // Vista "tienda": filas deslizables por marca/categoría (solo sin filtro ni búsqueda)
  const modoSecciones = categoria === 'Todos' && !busqueda.trim();
  const anchoCardCarrusel = Math.min(175, (anchoContenido - 40 - 12) / 2.2);

  const secciones = useMemo(() => {
    const titulos: Record<string, string> = {
      Apple: 'Tu iPhone ideal',
      Samsung: 'Samsung Galaxy',
    };
    const celulares = productos.filter((p) => p.categoria === 'Smartphones');
    const marcas = [...new Set(celulares.map((p) => p.marca))].sort(
      (a, b) => celulares.filter((p) => p.marca === b).length - celulares.filter((p) => p.marca === a).length,
    );
    return [
      {
        key: 'todos-celulares',
        titulo: 'Todos los celulares',
        items: celulares,
        verTodo: () => setCategoria('Smartphones'),
      },
      ...marcas.map((m) => ({
        key: `marca-${m}`,
        titulo: titulos[m] ?? `Celulares ${m}`,
        items: celulares.filter((p) => p.marca === m),
        verTodo: () => setBusqueda(m),
      })),
      ...['Tablets', 'Accesorios'].map((c) => ({
        key: `cat-${c}`,
        titulo: c === 'Tablets' ? 'Tablets' : 'Accesorios',
        items: productos.filter((p) => p.categoria === c),
        verTodo: () => setCategoria(c),
      })),
    ].filter((s) => s.items.length > 0);
  }, [productos]);

  // Top 5 ofertas (mayor descuento) para el carrusel deslizable
  const ofertas = useMemo(
    () => [...productos].sort((a, b) => b.descuento - a.descuento).slice(0, 5),
    [productos],
  );

  const stats = useMemo(() => {
    const activos = pedidos.filter((p) => p.estado !== 'cancelado');
    return {
      total: pedidos.length,
      porEntregar: pedidos.filter((p) => ['pendiente', 'en_proceso', 'enviado'].includes(p.estado)).length,
      ventas: activos.reduce((a, p) => a + p.total, 0),
    };
  }, [pedidos]);

  const nuevoPedido = (p: Producto) =>
    router.push({ pathname: '/pedido/nuevo', params: { productoId: String(p.id) } });

  const primerNombre = usuario?.nombre.split(' ')[0] ?? '';

  const cabecera = (
    <View>
      {/* ── Hero con saludo, búsqueda y métricas ── */}
      <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 14 }]}>
        <View style={styles.burbuja} />
        <View style={styles.contenedor}>
          <View style={styles.filaSaludo}>
            <View style={{ flex: 1 }}>
              <Text style={styles.hola}>Hola, {primerNombre} 👋</Text>
              <Text style={styles.holaSub}>¿Qué vendemos hoy?</Text>
            </View>
            <Pressable onPress={() => router.push('/perfil')} style={styles.avatar} accessibilityLabel="Ir a mi perfil">
              <Text style={styles.avatarLetra}>{primerNombre[0]?.toUpperCase() ?? 'U'}</Text>
            </Pressable>
          </View>

          <View style={styles.buscador}>
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              value={busqueda}
              onChangeText={setBusqueda}
              placeholder="Buscar iPhone, Samsung, iPad…"
              placeholderTextColor={colors.textMuted}
              style={[styles.buscadorInput, { outlineStyle: 'none' } as object]}
            />
            {!!busqueda && (
              <Pressable onPress={() => setBusqueda('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </Pressable>
            )}
          </View>

          <View style={styles.stats}>
            <Stat icono="receipt-outline" valor={String(stats.total)} label="Pedidos" onPress={() => router.push('/pedidos')} />
            <Stat icono="time-outline" valor={String(stats.porEntregar)} label="Por entregar" onPress={() => router.push('/pedidos')} />
            <Stat icono="trending-up-outline" valor={stats.ventas >= 1000 ? `S/ ${(stats.ventas / 1000).toFixed(1)} mil` : formatoSoles(stats.ventas)} label="Ventas" />
          </View>
        </View>
      </LinearGradient>

      <View style={styles.contenedor}>
        <ConnectionBanner />
        {desdeCache && (
          <View style={styles.avisoCache}>
            <Ionicons name="archive-outline" size={16} color={colors.info} />
            <Text style={styles.avisoCacheTexto}>Mostrando catálogo guardado en el teléfono (sin conexión a la API).</Text>
          </View>
        )}

        {/* ── Carrusel de ofertas (deslizable con el dedo) ── */}
        {ofertas.length > 0 && !busqueda && (
          <CarruselOfertas ofertas={ofertas} ancho={anchoContenido - 40} onElegir={nuevoPedido} />
        )}

        {/* ── Categorías ── */}
        <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {CATEGORIAS.map((c) => {
            const activo = c === categoria;
            return (
              <Pressable key={c} onPress={() => setCategoria(c)} style={[styles.chip, activo && styles.chipActivo]}>
                <Text style={[styles.chipTexto, activo && styles.chipTextoActivo]}>{c}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {modoSecciones ? (
          secciones.map((s) => (
            <FilaProductos
              key={s.key}
              titulo={s.titulo}
              productos={s.items}
              anchoCard={anchoCardCarrusel}
              onVerTodo={s.verTodo}
              onElegir={nuevoPedido}
            />
          ))
        ) : (
          <View style={styles.seccion}>
            <View style={{ flex: 1 }}>
              <Text style={styles.seccionTitulo} numberOfLines={1}>
                {busqueda.trim() ? `Resultados: ${busqueda.trim()}` : categoria}
              </Text>
              <Text style={styles.seccionSub}>{filtrados.length} productos</Text>
            </View>
            <Pressable
              onPress={() => {
                setBusqueda('');
                setCategoria('Todos');
              }}
              style={styles.btnVolver}
            >
              <Ionicons name="grid-outline" size={14} color={colors.primary} />
              <Text style={styles.btnVolverTexto}>Ver tienda</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
    {/* Fondo fijo detrás de la barra de estado para que el contenido no se mezcle con la hora */}
    <View style={[styles.barraEstado, { height: insets.top }]} />
    <FlatList
      key={columnas}
      style={{ backgroundColor: colors.background }}
      data={(cargando && !productos.length) || modoSecciones ? [] : filtrados}
      keyExtractor={(p) => String(p.id)}
      numColumns={columnas}
      ListHeaderComponent={cabecera}
      columnWrapperStyle={[styles.fila, { width: anchoContenido }]}
      contentContainerStyle={{ paddingBottom: 30 }}
      refreshControl={<RefreshControl refreshing={cargando && productos.length > 0} onRefresh={recargar} tintColor={colors.primary} />}
      renderItem={({ item }) => (
        <ProductCard producto={item} ancho={anchoCard} onPress={() => nuevoPedido(item)} onAgregar={() => nuevoPedido(item)} />
      )}
      ListEmptyComponent={
        modoSecciones && productos.length ? null : cargando ? (
          <LoadingView mensaje="Consultando catálogo en la API…" />
        ) : error ? (
          <ErrorView mensaje={error} onReintentar={recargar} />
        ) : (
          <ErrorView mensaje={`No encontramos productos para "${busqueda}".`} />
        )
      }
    />
    </View>
  );
}

/** Fila horizontal deslizable con el dedo, estilo tienda online. */
function FilaProductos({
  titulo,
  productos,
  anchoCard,
  onVerTodo,
  onElegir,
}: {
  titulo: string;
  productos: Producto[];
  anchoCard: number;
  onVerTodo: () => void;
  onElegir: (p: Producto) => void;
}) {
  return (
    <View style={{ marginTop: 22 }}>
      <View style={styles.filaCab}>
        <View style={{ flex: 1 }}>
          <Text style={styles.filaTitulo} numberOfLines={1}>
            {titulo}
          </Text>
          <View style={styles.filaSubrayado} />
        </View>
        <TouchableOpacity onPress={onVerTodo} activeOpacity={0.8} style={styles.btnVerTodo}>
          <Text style={styles.btnVerTodoTexto}>VER TODO</Text>
          <Ionicons name="chevron-forward" size={14} color="#fff" />
        </TouchableOpacity>
      </View>
      <FlatList
        horizontal
        data={productos}
        keyExtractor={(p) => `fila-${p.id}`}
        showsHorizontalScrollIndicator={false}
        nestedScrollEnabled
        snapToInterval={anchoCard + 12}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: 20, gap: 12, paddingTop: 12, paddingBottom: 4 }}
        renderItem={({ item }) => (
          <ProductCard producto={item} ancho={anchoCard} onPress={() => onElegir(item)} onAgregar={() => onElegir(item)} />
        )}
      />
    </View>
  );
}

function CarruselOfertas({
  ofertas,
  ancho,
  onElegir,
}: {
  ofertas: Producto[];
  ancho: number;
  onElegir: (p: Producto) => void;
}) {
  const [indice, setIndice] = useState(0);
  const paso = ancho + 12;

  return (
    <View style={{ marginTop: 16 }}>
      <FlatList
        horizontal
        data={ofertas}
        keyExtractor={(p) => `oferta-${p.id}`}
        showsHorizontalScrollIndicator={false}
        snapToInterval={paso}
        decelerationRate="fast"
        nestedScrollEnabled
        contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
        onMomentumScrollEnd={(e) => setIndice(Math.round(e.nativeEvent.contentOffset.x / paso))}
        onScroll={(e) => setIndice(Math.round(e.nativeEvent.contentOffset.x / paso))}
        scrollEventThrottle={32}
        renderItem={({ item, index }) => (
          <TouchableOpacity activeOpacity={0.9} onPress={() => onElegir(item)} style={{ width: ancho }}>
            <LinearGradient
              colors={index % 2 === 0 ? gradients.promo : gradients.cool}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.promo}
            >
              <View style={{ flex: 1 }}>
                <View style={styles.promoTag}>
                  <Ionicons name="flash" size={12} color={colors.accentWarm} />
                  <Text style={styles.promoTagTexto}>-{item.descuento}% · OFERTA</Text>
                </View>
                <Text style={styles.promoTitulo} numberOfLines={2}>
                  {item.nombre}
                </Text>
                <Text style={styles.promoPrecio}>{formatoSoles(item.precio)}</Text>
                <View style={styles.promoBtn}>
                  <Text style={styles.promoBtnTexto}>Crear pedido</Text>
                  <Ionicons name="arrow-forward" size={14} color={colors.accentWarm} />
                </View>
              </View>
              <Image source={{ uri: item.imagen }} style={styles.promoImg} contentFit="contain" />
            </LinearGradient>
          </TouchableOpacity>
        )}
      />
      <View style={styles.puntos}>
        {ofertas.map((o, i) => (
          <View key={o.id} style={[styles.punto, i === indice && styles.puntoActivo]} />
        ))}
      </View>
    </View>
  );
}

function Stat({
  icono,
  valor,
  label,
  onPress,
}: {
  icono: keyof typeof Ionicons.glyphMap;
  valor: string;
  label: string;
  onPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={styles.stat}>
      <Ionicons name={icono} size={16} color={colors.accent} />
      <Text style={styles.statValor} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  contenedor: { width: '100%', maxWidth: ANCHO_MAX, alignSelf: 'center' },
  hero: { paddingHorizontal: 20, paddingBottom: 22, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, overflow: 'hidden' },
  burbuja: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(0,194,255,0.16)',
    top: -90,
    right: -60,
  },
  filaSaludo: { flexDirection: 'row', alignItems: 'center' },
  hola: { color: '#fff', fontSize: 22, fontWeight: '800' },
  holaSub: { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginTop: 2 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetra: { color: '#fff', fontSize: 18, fontWeight: '800' },
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: radius.md,
    paddingHorizontal: 14,
    height: 48,
    marginTop: 16,
  },
  buscadorInput: { flex: 1, fontSize: 14, color: colors.text },
  stats: { flexDirection: 'row', gap: 10, marginTop: 14 },
  stat: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: radius.md,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  statValor: { color: '#fff', fontSize: 17, fontWeight: '800', marginTop: 4 },
  statLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 11, fontWeight: '600' },
  avisoCache: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.infoSoft,
    borderRadius: radius.md,
    padding: 10,
    marginHorizontal: 20,
    marginTop: 14,
  },
  avisoCacheTexto: { flex: 1, color: colors.info, fontSize: 12, fontWeight: '600' },
  filaCab: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 },
  filaTitulo: { fontSize: 18, fontWeight: '800', color: colors.text },
  filaSubrayado: { height: 3, width: 56, borderRadius: 2, backgroundColor: colors.accentWarm, marginTop: 5 },
  btnVerTodo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.sm,
  },
  btnVerTodoTexto: { color: '#fff', fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  btnVolver: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  btnVolverTexto: { color: colors.primary, fontSize: 12, fontWeight: '800' },
  barraEstado: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.primaryDeep,
    zIndex: 10,
  },
  puntos: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  punto: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.border },
  puntoActivo: { width: 20, backgroundColor: colors.primary },
  promo: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.xl,
    padding: 18,
    minHeight: 170,
    overflow: 'hidden',
    ...shadow,
  },
  promoTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  promoTagTexto: { color: colors.accentWarm, fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  promoTitulo: { color: '#fff', fontSize: 19, fontWeight: '800', marginTop: 8 },
  promoPrecio: { color: 'rgba(255,255,255,0.92)', fontSize: 13, fontWeight: '700', marginTop: 4 },
  promoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 12,
  },
  promoBtnTexto: { color: colors.accentWarm, fontWeight: '800', fontSize: 13 },
  promoImg: { width: 120, height: 130, marginLeft: 8 },
  chips: { paddingHorizontal: 20, gap: 8, paddingTop: 18, paddingBottom: 4 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  chipActivo: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTexto: { fontSize: 13, fontWeight: '700', color: colors.textSoft },
  chipTextoActivo: { color: '#fff' },
  seccion: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 16,
    marginBottom: 12,
  },
  seccionTitulo: { fontSize: 19, fontWeight: '800', color: colors.text },
  seccionSub: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  fila: { paddingHorizontal: 20, gap: 12, alignSelf: 'center' },
});
