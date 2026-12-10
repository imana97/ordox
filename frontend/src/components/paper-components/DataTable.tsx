import { DataTable } from 'react-native-paper';

interface ComponentProps {
  props: Record<string, any>;
  childrenElements?: React.ReactNode;
}

export const renderDataTable = ({ props, childrenElements }: ComponentProps) => {
  return (
    <DataTable style={props.style}>
      {childrenElements}
    </DataTable>
  );
};

export const renderDataTableHeader = ({ props, childrenElements }: ComponentProps) => {
  return (
    <DataTable.Header style={props.style}>
      {childrenElements}
    </DataTable.Header>
  );
};

export const renderDataTableTitle = ({ props, childrenElements }: ComponentProps) => {
  return (
    <DataTable.Title
      numeric={props.numeric}
      onPress={props.onPress || undefined}
      sortDirection={props.sortDirection || undefined}
      numberOfLines={props.numberOfLines}
      textStyle={props.textStyle}
      style={props.style}
      maxFontSizeMultiplier={props.maxFontSizeMultiplier}
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
    >
      {childrenElements}
    </DataTable.Title>
  );
};

export const renderDataTableRow = ({ props, childrenElements }: ComponentProps) => {
  return (
    <DataTable.Row
      onPress={props.onPress || undefined}
      onLongPress={props.onLongPress || undefined}
      style={props.style}
      rippleColor={props.rippleColor || undefined}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={props.accessibilityState}
      accessibilityRole={props.accessibilityRole}
      testID={props.testID}
    >
      {childrenElements}
    </DataTable.Row>
  );
};

export const renderDataTableCell = ({ props, childrenElements }: ComponentProps) => {
  return (
    <DataTable.Cell
      numeric={props.numeric}
      onPress={props.onPress || undefined}
      onLongPress={props.onLongPress || undefined}
      style={props.style}
      textStyle={props.textStyle}
      maxFontSizeMultiplier={props.maxFontSizeMultiplier}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={props.accessibilityState}
      accessibilityRole={props.accessibilityRole}
      testID={props.testID}
    >
      {childrenElements}
    </DataTable.Cell>
  );
};

export const renderDataTablePagination = ({ props }: ComponentProps) => {
  return (
    <DataTable.Pagination
      page={props.page}
      numberOfPages={props.numberOfPages}
      onPageChange={props.onPageChange || (() => {})}
      label={props.label}
      numberOfItemsPerPageList={props.numberOfItemsPerPageList}
      numberOfItemsPerPage={props.numberOfItemsPerPage}
      onItemsPerPageChange={props.onItemsPerPageChange || undefined}
      showFastPaginationControls={props.showFastPaginationControls}
      selectPageDropdownLabel={props.selectPageDropdownLabel}
      accessibilityLabel={props.accessibilityLabel}
      selectPageDropdownAccessibilityLabel={props.selectPageDropdownAccessibilityLabel}
      style={props.style}
      testID={props.testID}
    />
  );
};

